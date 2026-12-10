import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class NovacService {
  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return (
      this.config.get<string>('NOVAC_BASE_URL') ??
      'https://api.novacpayment.com'
    ).replace(/\/+$/, '');
  }

  async initiateCheckout(payload: {
    transactionReference: string;
    amount: number;
    currency: string;
    redirectUrl: string;
    checkoutCustomerData: {
      email: string;
      firstName: string;
      lastName: string;
      phoneNumber?: string;
    };
  }): Promise<{ transactionReference: string; paymentRedirectUrl: string }> {
    const publicKey = this.config.get<string>('NOVAC_PUBLIC_KEY');

    if (!publicKey) {
      throw new InternalServerErrorException('Novac public key is not configured.');
    }

    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}/api/v1/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: publicKey,
        },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new BadGatewayException('Could not connect to Novac.');
    }

    const result = await response.json().catch(() => null) as {
      status?: boolean;
      message?: string;
      data?: {
        transactionReference?: string;
        paymentRedirectUrl?: string;
      };
    } | null;

    if (
      !response.ok ||
      !result?.data?.transactionReference ||
      !result.data.paymentRedirectUrl
    ) {
      throw new BadGatewayException(
        result?.message ?? 'Novac could not initialize this checkout.',
      );
    }

    return {
      transactionReference: result.data.transactionReference,
      paymentRedirectUrl: result.data.paymentRedirectUrl,
    };
  }

  async verifyTransaction(reference: string): Promise<{
    transactionReference: string;
    status: string;
    amount: number;
    currency: string;
    domain?: string;
  }> {
    const secretKey = this.config.get<string>('NOVAC_SECRET_KEY');

    if (!secretKey) {
      throw new InternalServerErrorException('Novac secret key is not configured.');
    }

    let response: Response;

    try {
      response = await fetch(
        `${this.baseUrl}/api/v1/checkout/${encodeURIComponent(reference)}/verify`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
        },
      );
    } catch {
      throw new BadGatewayException('Could not reach Novac verification service.');
    }

    const result = await response.json().catch(() => null) as {
      message?: string;
      data?: {
        transactionReference?: string;
        status?: string;
        amount?: number | string;
        currency?: string;
        domain?: string;
      };
    } | null;

    const data = result?.data;

    if (
      !response.ok ||
      !data?.transactionReference ||
      !data.status ||
      data.amount === undefined ||
      !data.currency
    ) {
      throw new BadGatewayException(
        result?.message ?? 'Novac transaction verification failed.',
      );
    }

    return {
      transactionReference: data.transactionReference,
      status: data.status.toLowerCase(),
      amount: Number(data.amount),
      currency: data.currency.toUpperCase(),
      domain: data.domain,
    };
  }

  assertWebhookSource(ip: string | undefined): void {
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      return;
    }

    const allowed = (
      this.config.get<string>('NOVAC_WEBHOOK_ALLOWED_IPS') ??
      '18.233.137.110'
    )
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    const normalizedIp = ip?.replace(/^::ffff:/, '');

    if (!normalizedIp || !allowed.includes(normalizedIp)) {
      throw new UnauthorizedException('Webhook source IP is not allowed.');
    }
  }
}
