import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Enable CORS for frontend storefronts, Google Sites embeds, and desktop POS clients
  app.enableCors({
    origin: '*', // Restrict to specific domains in production (e.g., ['https://jsecommerce.pi', 'https://sites.google.com'])
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Global validation pipe for strict DTO payload sanitization & transformation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT || 4000;
  await app.listen(port);
  
  logger.log(`🚀 JSEcommerce API Gateway is running on: http://localhost:${port}`);
}

bootstrap();
