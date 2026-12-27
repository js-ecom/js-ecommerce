import { Injectable, UnauthorizedException } from "@nestjs/common";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticatorTransport,
  type VerifiedRegistrationResponse,
  type VerifiedAuthenticationResponse,
} from "@simplewebauthn/server";
import { prisma } from '@jsecommerce/database';
const db = prisma as Record<string, any>;
import * as crypto from "crypto";
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
redis.on("error", () => {});

@Injectable()
export class WebAuthnService {
  private readonly rpName = process.env.WEBAUTHN_RP_NAME || "OmniCommerce";
  private readonly rpID = process.env.WEBAUTHN_RP_ID || "localhost";
  private readonly origin =
    process.env.WEBAUTHN_ORIGIN || "http://localhost:3000";

  async getRegistrationOptions(userId: string) {
    const user = await db.user.findUnique({
      where: { id: userId },
      include: { authenticators: true },
    });

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    const options = await generateRegistrationOptions({
      rpName: this.rpName,
      rpID: this.rpID,
      userName: user.email || user.phone || user.id,
      userDisplayName: user.name || "Store User",
      attestationType: "none",
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
      excludeCredentials: user.authenticators.map(
        (auth: { credentialID: string; transports?: string | null }) => ({
          id: auth.credentialID,
          transports: auth.transports
            ? (auth.transports.split(",") as AuthenticatorTransport[])
            : undefined,
        }),
      ),
    });

    await redis.set(`webauthn:reg:${userId}`, options.challenge, "EX", 300);
    return options;
  }

  async verifyRegistration(
    userId: string,
    attestation: Parameters<typeof verifyRegistrationResponse>[0]["response"],
  ) {
    const expectedChallenge = await redis.get(`webauthn:reg:${userId}`);
    if (!expectedChallenge) {
      throw new UnauthorizedException("Registration challenge expired");
    }

    const verification = await verifyRegistrationResponse({
      response: attestation,
      expectedChallenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      throw new UnauthorizedException(
        "Passkey registration verification failed",
      );
    }

    await redis.del(`webauthn:reg:${userId}`);

    const { credential } = verification.registrationInfo;

    await db.authenticator.create({
      data: {
        credentialID: credential.id,
        userId,
        credentialPublicKey: Buffer.from(credential.publicKey),
        counter: BigInt(credential.counter),
        credentialDeviceType:
          verification.registrationInfo.credentialDeviceType,
        credentialBackedUp: verification.registrationInfo.credentialBackedUp,
        transports: credential.transports?.join(",") || null,
      },
    });

    return { verified: true, credentialId: credential.id };
  }

  async getLoginOptions(identifier?: string) {
    let allowCredentials:
      Array<{ id: string; transports?: AuthenticatorTransport[] }> | undefined;

    if (identifier) {
      const user = await db.user.findFirst({
        where: {
          OR: [
            { email: identifier },
            { phone: identifier },
            { id: identifier },
          ],
        },
        include: { authenticators: true },
      });

      if (user && user.authenticators.length > 0) {
        allowCredentials = user.authenticators.map(
          (auth: { credentialID: string; transports?: string | null }) => ({
            id: auth.credentialID,
            transports: auth.transports
              ? (auth.transports.split(",") as AuthenticatorTransport[])
              : undefined,
          }),
        );
      }
    }

    const options = await generateAuthenticationOptions({
      rpID: this.rpID,
      userVerification: "preferred",
      allowCredentials,
    });

    const challengeKey = crypto.randomUUID();
    await redis.set(
      `webauthn:auth:${challengeKey}`,
      options.challenge,
      "EX",
      300,
    );

    return { ...options, challengeKey };
  }

  async verifyLogin(
    assertion: Parameters<typeof verifyAuthenticationResponse>[0]["response"],
    challengeKeyOrValue: string,
  ) {
    const expectedChallenge =
      (await redis.get(`webauthn:auth:${challengeKeyOrValue}`)) ||
      challengeKeyOrValue;

    const authenticator = await db.authenticator.findUnique({
      where: { credentialID: assertion.id },
      include: { user: true },
    });

    if (!authenticator) {
      throw new UnauthorizedException("Authenticator not registered");
    }

    const verification = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID,
      credential: {
        id: authenticator.credentialID,
        publicKey: new Uint8Array(authenticator.credentialPublicKey),
        counter: Number(authenticator.counter),
        transports: authenticator.transports
          ? (authenticator.transports.split(",") as AuthenticatorTransport[])
          : undefined,
      },
    });

    if (!verification.verified) {
      throw new UnauthorizedException("Passkey authentication failed");
    }

    await redis.del(`webauthn:auth:${challengeKeyOrValue}`);

    await db.authenticator.update({
      where: { credentialID: authenticator.credentialID },
      data: { counter: BigInt(verification.authenticationInfo.newCounter) },
    });

    return authenticator.user;
  }
}
