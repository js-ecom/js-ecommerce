import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { WebAuthnService } from './webauthn.service';
import { MultiAuthService } from './multi-auth.service';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'super-secret-jsecommerce-key',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [WebAuthnService, MultiAuthService],
  exports: [WebAuthnService, MultiAuthService],
})
export class AuthModule {}
