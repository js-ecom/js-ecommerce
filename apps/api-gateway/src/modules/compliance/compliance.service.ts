import { Injectable } from '@nestjs/common';
import { db as prisma } from '@jsecommerce/database';

@Injectable()
export class ComplianceService {
  async registerKyb(
    ownerId: string,
    dto: {
      legalName: string;
      registrationNumber: string;
      countryCode: string;
      businessType: string;
      taxId?: string;
    },
  ) {
    const business = await prisma.businessEntity.create({
      data: {
        ownerId,
        legalName: dto.legalName,
        registrationNumber: dto.registrationNumber,
        countryCode: dto.countryCode,
        businessType: dto.businessType,
        taxId: dto.taxId,
        kybStatus: 'PENDING_REVIEW',
        kycStatus: 'PENDING_REVIEW',
      },
    });

    return {
      success: true,
      message: 'KYB details submitted successfully.',
      businessId: business.id,
      kybStatus: business.kybStatus,
    };
  }

  async getKybStatus(businessId: string) {
    const business = await prisma.businessEntity.findUnique({
      where: { id: businessId },
    });
    if (!business) {
      return { status: 'UNVERIFIED', message: 'No business registration found.' };
    }
    return business;
  }

  async handleComplianceWebhook(payload: {
    businessId: string;
    kybStatus?: 'UNVERIFIED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
    kycStatus?: 'UNVERIFIED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  }) {
    const updated = await prisma.businessEntity.update({
      where: { id: payload.businessId },
      data: {
        ...(payload.kybStatus ? { kybStatus: payload.kybStatus } : {}),
        ...(payload.kycStatus ? { kycStatus: payload.kycStatus } : {}),
      },
    });

    return { success: true, business: updated };
  }
}