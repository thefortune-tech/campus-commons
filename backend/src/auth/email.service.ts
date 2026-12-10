import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly transporter: ReturnType<typeof nodemailer.createTransport>;
  private readonly sender: string;

  constructor(private readonly config: ConfigService) {
    const host = this.config.getOrThrow<string>('SMTP_HOST');
    const port = Number(this.config.getOrThrow<string>('SMTP_PORT'));
    const user = this.config.getOrThrow<string>('SMTP_USER');
    const password = this.config
      .getOrThrow<string>('SMTP_APP_PASSWORD')
      .replace(/\s/g, '');

    this.sender = this.config.getOrThrow<string>('EMAIL_FROM');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass: password,
      },
    });
  }

  async sendVerificationCode(email: string, code: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject: 'Verify your Campus Commons account',
        html: `
          <div style="font-family: Arial, sans-serif;">
            <h2>Welcome to Campus Commons!</h2>
            <p>Use this code to verify your email address:</p>
            <h1 style="letter-spacing: 6px;">${code}</h1>
            <p>This code expires in 10 minutes.</p>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Gmail verification email error:', error);
      throw new InternalServerErrorException(
        'Unable to send verification email.',
      );
    }
  }

  async sendPasswordResetLink(
    email: string,
    resetUrl: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: this.sender,
        to: email,
        subject: 'Reset your Campus Commons password',
        html: `
          <div style="font-family: Arial, sans-serif;">
            <h2>Password reset requested</h2>
            <p>Click the link below to reset your Campus Commons password.</p>
            <p>
              <a href="${resetUrl}"
                 style="display:inline-block;padding:12px 20px;background:#111827;color:#fff;text-decoration:none;border-radius:6px;">
                Reset password
              </a>
            </p>
            <p>This link expires in 15 minutes and can only be used once.</p>
            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,
      });
    } catch (error) {
      console.error('Gmail password reset email error:', error);
      throw new InternalServerErrorException(
        'Unable to send password reset email.',
      );
    }
  }
}

