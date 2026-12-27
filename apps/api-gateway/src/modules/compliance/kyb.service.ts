import { Injectable } from '@nestjs/common';
import { prisma } from '@jsecommerce/database';
const db = prisma as Record<string, any>;
import * as crypto from 'crypto';

@Injectable()
export class KybService {
  async registerBusinessAndStartKyb(
    userId: string,
    dto: {
      legalName: string;
      registrationNumber: string;
      countryCode: string;
      businessType: string;
    },
  ) {
    const business = await db.businessEntity.create({
      data: {
        ownerId: userId,
        ...dto,
        kybStatus: 'PENDING_REVIEW',
        kycStatus: 'PENDING_REVIEW',
      },
    });

    const externalUserId = `biz_${business.id}`;
    const ts = Math.floor(Date.now() / 1000).toString();
    const path = `/resources/accessTokens?userId=${externalUserId}&levelName=kyb-standard`;
    const signature = crypto
      .createHmac('sha256', process.env.SUMSUB_SECRET_KEY || '')
      .update(ts + 'POST' + path)
      .digest('hex');

    let kybSdkToken: string | null = null;
    if (process.env.SUMSUB_APP_TOKEN && process.env.SUMSUB_SECRET_KEY) {
      const res = await fetch(`https://api.sumsub.com${path}`, {
        method: 'POST',
        headers: {
          'X-App-Token': process.env.SUMSUB_APP_TOKEN,
          'X-App-Access-Sig': signature,
          'X-App-Access-Ts': ts,
        },
      });
      const tokenData = await res.json();
      kybSdkToken = tokenData.token ?? null;
    }

    return { business, kybSdkToken };
  }
}