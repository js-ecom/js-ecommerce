import { Controller, Post, Body } from '@nestjs/common';
import { WebAuthnService } from './webauthn.service';
import { MultiAuthService } from './multi-auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly webAuthnService: WebAuthnService,
    private readonly multiAuthService: MultiAuthService,
  ) {}

  // --- PASSKEYS & DEVICE BIOMETRICS ---
  @Post('passkey/register-options')
  getPasskeyRegOptions(@Body('userId') userId: string) {
    return this.webAuthnService.getRegistrationOptions(userId);
  }

  @Post('passkey/register-verify')
  verifyPasskeyReg(@Body() body: { userId: string; attestation: any }) {
    return this.webAuthnService.verifyRegistration(body.userId, body.attestation);
  }

  @Post('passkey/login-options')
  getPasskeyLoginOptions(@Body('identifier') identifier?: string) {
    return this.webAuthnService.getLoginOptions(identifier);
  }

  @Post('passkey/login-verify')
  async verifyPasskeyLogin(@Body() body: { assertion: any; challenge: string }) {
    const user = await this.webAuthnService.verifyLogin(body.assertion, body.challenge);
    return this.multiAuthService.issueSessionToken(user);
  }

  // --- PHONE & EMAIL OTP ---
  @Post('otp/send')
  sendOtp(@Body() body: { channel: 'PHONE' | 'EMAIL'; target: string }) {
    return this.multiAuthService.sendOtp(body.channel, body.target);
  }

  @Post('otp/verify')
  verifyOtp(@Body() body: { channel: 'PHONE' | 'EMAIL'; target: string; code: string }) {
    return this.multiAuthService.verifyOtp(body.channel, body.target, body.code);
  }

  // --- OAUTH (GOOGLE / APPLE) ---
  @Post('oauth/callback')
  oauthCallback(
    @Body()
    body: {
      provider: 'google' | 'apple';
      providerAccountId: string;
      email: string;
      name?: string;
    },
  ) {
    return this.multiAuthService.handleOAuthCallback(body);
  }

  // --- WEB3 BLOCKCHAIN WALLET LOGIN ---
  @Post('web3/verify')
  verifyWeb3(
    @Body()
    body: {
      walletAddress: `0x${string}`;
      message: string;
      signature: `0x${string}`;
    },
  ) {
    return this.multiAuthService.verifyWalletSignature(
      body.walletAddress,
      body.message,
      body.signature,
    );
  }
}
