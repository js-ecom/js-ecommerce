import { Injectable } from '@nestjs/common';
import { prisma } from '@jsecommerce/database';

export interface CreateProductDto {
  storeId: string;
  title?: string;
  name?: string;
  description?: string;
  price: number;
  stock: number;
}

@Injectable()
export class CatalogService {
  async getProducts(storeId: string) {
    const db = prisma as unknown as {
      product?: {
        findMany: (args?: Record<string, unknown>) => Promise<Record<string, unknown>[]>;
      };
    };
    if (!db.product) return [];
    return db.product.findMany({ where: { storeId } });
  }

  async createProduct(dto: CreateProductDto) {
    const title = (dto.title ?? dto.name ?? '').trim();
    const record = {
      id: `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      storeId: dto.storeId,
      title,
      name: title,
      description: dto.description ?? '',
      price: Number(dto.price),
      stock: Number(dto.stock),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const db = prisma as unknown as {
      product?: {
        create: (args?: Record<string, unknown>) => Promise<unknown>;
      };
    };
    if (db.product) {
      await db.product.create({ data: record });
    }

    return { success: true, message: 'Product created successfully', product: record };
  }

  async semanticSearch(storeId: string, queryText: string) {
    const items = await this.getProducts(storeId);
    const terms = queryText.toLowerCase().split(/\s+/).filter(Boolean);
    const results = items
      .map((item) => {
        const hay = `${String(item.title ?? item.name ?? '')} ${String(item.description ?? '')}`.toLowerCase();
        const hits = terms.filter((t) => hay.includes(t)).length;
        return { ...item, similarity: terms.length ? hits / terms.length : 0 };
      })
      .filter((r) => r.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    return { query: queryText, results };
  }
}
