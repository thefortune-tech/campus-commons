import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly sender: string;

  constructor(private readonly config: ConfigService) {
    this.resend = new Resend(
      this.config.getOrThrow<string>('RESEND_API_KEY'),
    );

    this.sender = this.config.get<string>(
      'EMAIL_FROM',
      'Campus Commons <onboarding@resend.dev>',
    );
  }

  async sendVerificationCode(email: string, code: string): Promise<void> {
    try {
      const { error } = await this.resend.emails.send({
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

      if (error) {
        console.error('Resend verification email error:', error);
        throw new Error(error.message);
      }
    } catch (error) {
      console.error('Verification email delivery failed:', error);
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
      const { error } = await this.resend.emails.send({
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

      if (error) {
        console.error('Resend password reset email error:', error);
        throw new Error(error.message);
      }
    } catch (error) {
      console.error('Password reset email delivery failed:', error);
      throw new InternalServerErrorException(
        'Unable to send password reset email.',
      );
    }
  }
}
