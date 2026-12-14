import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseAdminService } from './firebase/firebase-admin.service.js';
import { JwtService } from '@nestjs/jwt';
import {
  randomInt,
  randomBytes,
  createHmac,
  createHash,
  timingSafeEqual,
} from 'node:crypto';
import * as bcrypt from 'bcryptjs';

import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from './email.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
    private readonly firebaseAdmin: FirebaseAdminService,
  ) {}


  async createFirebaseSession(token: string, suppliedName?: string) {
    const decoded = await this.firebaseAdmin.verifyIdToken(token);

    if (!decoded.uid || !decoded.email || decoded.email_verified !== true) {
      throw new UnauthorizedException('A verified email address is required.');
    }

    const email = decoded.email.trim().toLowerCase();

    const linkedUser = await this.prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });

    if (linkedUser) {
      if (linkedUser.email.toLowerCase() !== email) {
        throw new ConflictException('This Firebase account is linked to a different email.');
      }

      if (linkedUser.status === 'SUSPENDED') {
        throw new ForbiddenException('This account has been suspended.');
      }

      if (linkedUser.status !== 'ACTIVE') {
        throw new ForbiddenException('This account is not active.');
      }

      return {
        success: true,
        user: {
          id: linkedUser.id,
          fullName: linkedUser.fullName,
          email: linkedUser.email,
          role: linkedUser.role,
        },
      };
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser?.firebaseUid) {
      throw new ConflictException('This email is linked to another Firebase account.');
    }

    if (existingUser?.status === 'SUSPENDED') {
      throw new ForbiddenException('This account has been suspended.');
    }

    const fullName =
      suppliedName?.trim() ||
      decoded.name?.trim() ||
      email.split('@')[0];

    const now = new Date();

    const user = existingUser
      ? await this.prisma.user.update({
          where: { id: existingUser.id },
          data: {
            firebaseUid: decoded.uid,
            status: 'ACTIVE',
            emailVerifiedAt: existingUser.emailVerifiedAt ?? now,
            verifiedAt: existingUser.verifiedAt ?? now,
          },
        })
      : await this.prisma.user.create({
          data: {
            fullName,
            email,
            firebaseUid: decoded.uid,
            passwordHash: null,
            status: 'ACTIVE',
            emailVerifiedAt: now,
            verifiedAt: now,
          },
        });

    return {
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    };
  }
  private hashCode(userId: string, code: string): string {
    const secret = this.config.getOrThrow<string>('JWT_SECRET');

    return createHmac('sha256', secret)
      .update(`${userId}:${code}`)
      .digest('hex');
  }

  private codesMatch(storedHash: string, suppliedHash: string): boolean {
    const stored = Buffer.from(storedHash, 'hex');
    const supplied = Buffer.from(suppliedHash, 'hex');

    return stored.length === supplied.length &&
      timingSafeEqual(stored, supplied);
  }

  private async issueVerificationCode(
    userId: string,
    email: string,
  ): Promise<void> {
    const code = randomInt(100000, 1000000).toString();

    await this.prisma.emailVerificationCode.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    await this.prisma.emailVerificationCode.create({
      data: {
        userId,
        codeHash: this.hashCode(userId, code),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await this.emailService.sendVerificationCode(email, code);
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        fullName: dto.fullName.trim(),
        email,
        passwordHash,
      },
    });

    await this.issueVerificationCode(user.id, user.email);

    return {
      success: true,
      message: 'Account created. Check your email for the verification code.',
    };
  }

  async verifyEmail(email: string, code: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid or expired verification code.');
    }

    if (user.status === 'ACTIVE') {
      return { success: true, message: 'Email is already verified.' };
    }

    if (user.status !== 'PENDING_VERIFICATION') {
      throw new ForbiddenException('This account cannot be verified.');
    }

    const record = await this.prisma.emailVerificationCode.findFirst({
      where: { userId: user.id, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (!record || record.attempts >= 5) {
      throw new UnauthorizedException('Invalid or expired verification code.');
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await this.prisma.emailVerificationCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });

      throw new UnauthorizedException('Invalid or expired verification code.');
    }

    const suppliedHash = this.hashCode(user.id, code);

    if (!this.codesMatch(record.codeHash, suppliedHash)) {
      const nextAttempts = record.attempts + 1;

      await this.prisma.emailVerificationCode.update({
        where: { id: record.id },
        data: {
          attempts: { increment: 1 },
          ...(nextAttempts >= 5 ? { consumedAt: new Date() } : {}),
        },
      });

      throw new UnauthorizedException('Invalid or expired verification code.');
    }

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.emailVerificationCode.updateMany({
        where: {
          id: record.id,
          consumedAt: null,
          attempts: { lt: 5 },
        },
        data: { consumedAt: new Date() },
      });

      if (claimed.count !== 1) {
        throw new UnauthorizedException('Invalid or expired verification code.');
      }

      await tx.user.update({
        where: { id: user.id },
        data: {
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      });
    });

    return {
      success: true,
      message: 'Email verified successfully. You can now log in.',
    };
  }

  async resendCode(email: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user?.status === 'PENDING_VERIFICATION') {
      await this.issueVerificationCode(user.id, user.email);
    }

    return {
      success: true,
      message: 'If the account needs verification, a new code has been sent.',
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException('Please verify your email before logging in.');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    return {
      success: true,
      accessToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    };
  }

  async forgotPassword(email: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Always return the same response to avoid exposing registered emails.
    if (user?.status === 'ACTIVE') {
      const token = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(token).digest('hex');
      const now = new Date();

      await this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });

      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      const frontendUrl = this.config.getOrThrow<string>('FRONTEND_URL');
      const resetUrl =
        `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${token}`;

      try {
        await this.emailService.sendPasswordResetLink(user.email, resetUrl);
      } catch (error) {
        console.error('Password reset email delivery failed:', error);
      }
    }

    return {
      success: true,
      message: 'If an account exists with that email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const now = new Date();

    const resetRecord = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
    });

    if (!resetRecord) {
      throw new UnauthorizedException('Invalid or expired password reset link.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: resetRecord.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) {
        throw new UnauthorizedException('Invalid or expired password reset link.');
      }

      await tx.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      });

      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetRecord.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });
    });

    return {
      success: true,
      message: 'Password reset successfully. Please log in with your new password.',
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    if (currentPassword === newPassword) {
      throw new ForbiddenException(
        'Your new password must be different from your current password.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    });

    return {
      success: true,
      message: 'Password changed successfully. Please log in again.',
    };
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });

    return {
      success: true,
      message: 'You have been logged out successfully.',
    };
  }
}
