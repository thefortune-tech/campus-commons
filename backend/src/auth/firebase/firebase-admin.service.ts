import {
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  App,
  cert,
  getApp,
  initializeApp,
} from 'firebase-admin/app';
import {
  DecodedIdToken,
  getAuth,
} from 'firebase-admin/auth';

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private app!: App;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const projectId = this.config.getOrThrow<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.config.getOrThrow<string>('FIREBASE_CLIENT_EMAIL');
    const privateKey = this.config
      .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
      .replace(/\\n/g, '\n');

    try {
      this.app = getApp();
    } catch {
      this.app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
      });
    }
  }

  async verifyIdToken(token: string): Promise<DecodedIdToken> {
    try {
      return await getAuth(this.app).verifyIdToken(token, true);
    } catch {
      throw new UnauthorizedException('Invalid or expired Firebase session.');
    }
  }
}
