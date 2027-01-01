import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CompatTransactionClient } from '../prisma/prisma.service';
import { SyncOrderDto } from './pos.dto';

@Injectable()
export class PosService {
  private readonly logger = new Logger(PosService.name);

  constructor(private readonly prisma: PrismaService) {}

  async reconcileOfflineOrder(dto: SyncOrderDto) {
    const offlineRef = `OFFLINE_${dto.localOrderId}`;

    const existingOrder = await this.prisma.order.findFirst({
      where: {
        storeId: dto.storeId,
        blockchainTxHash: offlineRef,
      },
    });

    if (existingOrder) {
      this.logger.warn(`Duplicate POS sync ignored for localOrderId: ${dto.localOrderId}`);
      return {
        status: 'ALREADY_SYNCED',
        cloudOrderId: existingOrder.id,
        localOrderId: dto.localOrderId,
      };
    }

    return await this.prisma.$transaction(async (tx: CompatTransactionClient) => {
      const walkInUser = await tx.user.upsert({
        where: { email: 'pos-walkin@jsecommerce.local' },
        update: {},
        create: {
          email: 'pos-walkin@jsecommerce.local',
          name: 'POS Walk-In Customer',
        },
      });

      const cloudOrder = await tx.order.create({
        data: {
          storeId: dto.storeId,
          userId: walkInUser.id,
          paymentRail: dto.paymentRail,
          paymentStatus: 'PAID',
          currency: 'USD',
          totalAmount: dto.totalAmount,
          blockchainTxHash: offlineRef,
          createdAt: new Date(dto.createdAt),
          items: {
            create: dto.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.price,
            })),
          },
        },
      });

      for (const item of dto.items) {
        await tx.product.updateMany({
          where: {
            id: item.productId,
            storeId: dto.storeId,
          },
          data: {
            stock: {
              decrement: item.quantity,
            },
            stockQty: {
              decrement: item.quantity,
            },
          },
        });
      }

      return {
        status: 'RECONCILED',
        cloudOrderId: cloudOrder.id,
        localOrderId: dto.localOrderId,
      };
    });
  }
}