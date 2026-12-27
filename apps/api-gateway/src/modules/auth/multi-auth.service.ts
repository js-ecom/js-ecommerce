import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@jsecommerce/database';
const db = prisma as Record<string, any>;
import { verifyMessage } from 'viem';
import * as crypto from 'crypto';
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
redis.on("error", () => {});

@Injectable()
export class MultiAuthService {
  constructor(private readonly jwtService: JwtService) {}

  issueSessionToken(user: { id: string; email?: string | null; phone?: string | null }) {
    const payload = { sub: user.id, email: user.email, phone: user.phone };
    return {
      accessToken: this.jwtService.sign(payload),
      user,
    };
  }

  async sendOtp(channel: 'PHONE' | 'EMAIL', target: string) {
    const otp = crypto.randomInt(100000, 999999).toString();
    await redis.set(`otp:${channel}:${target}`, otp, 'EX', 300);
    console.log(`[OTP DISPATCH] ${channel} -> ${target}: ${otp}`);
    return { sent: true, expiresInSeconds: 300 };
  }

  async verifyOtp(channel: 'PHONE' | 'EMAIL', target: string, code: string) {
    const stored = await redis.get(`otp:${channel}:${target}`);
    if (!stored || stored !== code) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    await redis.del(`otp:${channel}:${target}`);

    const user =
      channel === 'EMAIL'
        ? await db.user.upsert({
            where: { email: target },
            update: {},
            create: { email: target },
          })
        : await db.user.upsert({
            where: { phone: target },
            update: {},
            create: { phone: target },
          });

    return this.issueSessionToken(user);
  }

  async handleOAuthCallback(profile: {
    provider: 'google' | 'apple';
    providerAccountId: string;
    email: string;
    name?: string;
  }) {
    const existingOAuth = await db.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: { user: true },
    });

    if (existingOAuth) {
      return this.issueSessionToken(existingOAuth.user);
    }

    const user = await db.user.upsert({
      where: { email: profile.email },
      update: { name: profile.name },
      create: {
        email: profile.email,
        name: profile.name,
        oauthAccounts: {
          create: {
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
          },
        },
      },
    });

    return this.issueSessionToken(user);
  }

  async verifyWalletSignature(
    walletAddress: `0x${string}`,
    message: string,
    signature: `0x${string}`,
  ) {
    const isValid = await verifyMessage({
      address: walletAddress,
      message,
      signature,
    });

    if (!isValid) {
      throw new UnauthorizedException('Invalid wallet signature');
    }

    const user = await db.user.upsert({
      where: { walletAddress: walletAddress.toLowerCase() },
      update: {},
      create: { walletAddress: walletAddress.toLowerCase() },
    });

    return this.issueSessionToken(user);
  }
}