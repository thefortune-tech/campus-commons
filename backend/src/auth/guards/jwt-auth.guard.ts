import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { FirebaseAdminService } from '../firebase/firebase-admin.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

type AuthenticatedRequest = {
  headers: {
    authorization?: string;
  };
  user?: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  };
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly firebaseAdmin: FirebaseAdminService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    console.log('[AUTH DIAGNOSTIC]', {
  authorizationPresent: Boolean(authorization),
  authorizationScheme: authorization?.split(/\s+/)[0] ?? null,
  tokenPresent: Boolean(token),
});
    if (!token) {
      throw new UnauthorizedException('Authentication is required.');
    }

    const decoded = await this.firebaseAdmin.verifyIdToken(token);

    if (!decoded.uid || !decoded.email || decoded.email_verified !== true) {
      throw new UnauthorizedException('A verified Firebase session is required.');
    }

    const user = await this.prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Campus Commons account not found.');
    }

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException('This account has been suspended.');
    }

    if (user.status !== 'ACTIVE' || user.email.toLowerCase() !== decoded.email.toLowerCase()) {
      throw new UnauthorizedException('Your session is no longer valid.');
    }

    request.user = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    return true;
  }
}
