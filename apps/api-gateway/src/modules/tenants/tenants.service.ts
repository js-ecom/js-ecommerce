import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@jsecommerce/database';
const db = prisma as Record<string, any>;

@Injectable()
export class TenantsService {
  async resolveStoreByHost(host: string) {
    const cleanHost = host.split(':')[0].toLowerCase();

    const store = await db.store.findFirst({
      where: {
        OR: [
          { customDomain: cleanHost },
          { localDbUrl: cleanHost },
          { slug: cleanHost.split('.')[0] },
        ],
      },
      include: {
        pages: {
          where: { isPublished: true },
          select: { id: true, title: true, path: true },
        },
        extensions: {
          where: { isActive: true },
          include: { extension: true },
        },
      },
    });

    if (!store) {
      throw new NotFoundException(`No storefront mapped to host: ${cleanHost}`);
    }

    return store;
  }

  async createStorefront(dto: {
    businessId: string;
    name: string;
    slug: string;
    localDbUrl?: string;
    customDomain?: string;
    defaultCurrency?: string;
  }) {
    return db.store.create({
      data: {
        ...dto,
        pages: {
          create: {
            title: 'Home',
            path: '/',
            layoutJson: {
              html: `<section class="p-16 text-center"><h1>Welcome to ${dto.name}</h1></section>`,
              css: '',
            },
          },
        },
      },
    });
  }
}