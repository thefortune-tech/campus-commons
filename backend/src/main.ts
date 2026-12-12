
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';

import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security headers
  app.use(helmet());

  // Small in-process throttle for authentication abuse. Production deployments
  // should replace this with a shared Redis-backed limiter.
  const authWindows = new Map<string, { count: number; resetAt: number }>();
  app.use((request, response, next) => {
    if (!/^\/api\/v1\/auth\/(login|forgot-password|reset-password|resend-code|verify-email)/.test(request.path)) {
      next();
      return;
    }
    const key = `${request.ip}:${request.path}`;
    const now = Date.now();
    const current = authWindows.get(key);
    if (!current || current.resetAt <= now) {
      authWindows.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    current.count += 1;
    if (current.count > 20) {
      response.setHeader('Retry-After', '60');
      response.status(429).json({ statusCode: 429, message: 'Too many authentication attempts.', error: 'Too Many Requests' });
      return;
    }
    next();
  });

  // API versioning prefix
  app.setGlobalPrefix('api/v1');

  // Cross-origin resource sharing
  app.enableCors({
    origin: process.env.FRONTEND_URL?.split(',') ?? [
      'http://localhost:5173',
    ],
    credentials: true,
  });

  // Global request validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.PORT ?? 5000;

  await app.listen(port);

  console.log(`Campus Commons API running on port ${port}`);
}

bootstrap();
