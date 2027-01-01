import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AiAdminController } from './ai-admin.controller';
import { BearerJwtGuard } from '../auth/guards/bearer-jwt.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET || 'dev-secret-change-in-prod',
      }),
    }),
  ],
  controllers: [AiAdminController],
  providers: [BearerJwtGuard],
})
export class AiAdminModule {}