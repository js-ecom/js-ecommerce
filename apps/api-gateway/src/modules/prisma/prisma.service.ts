import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { prisma } from "@jsecommerce/database";

export type CompatTransactionClient = typeof prisma & Record<string, any>;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  public readonly client: CompatTransactionClient = prisma as CompatTransactionClient;

  async onModuleInit(): Promise<void> {
    // MongoDB client connects lazily on first operation.
  }

  async onModuleDestroy(): Promise<void> {
    if (typeof (prisma as unknown as { $disconnect?: () => Promise<void> }).$disconnect === "function") {
      await (prisma as unknown as { $disconnect: () => Promise<void> }).$disconnect();
    }
  }

  async $transaction<R>(fn: (tx: CompatTransactionClient) => Promise<R>): Promise<R> {
    const txClient = prisma as CompatTransactionClient;
    if (typeof txClient.$transaction === "function") {
      return txClient.$transaction(fn);
    }
    return fn(txClient);
  }

  get user() { return this.client.user; }
  get oAuthAccount() { return this.client.oAuthAccount; }
  get authenticator() { return this.client.authenticator; }
  get businessEntity() { return this.client.businessEntity; }
  get extensionApp() { return this.client.extensionApp; }
  get installedExtension() { return this.client.installedExtension; }
  get store() { return this.client.store; }
  get product() { return this.client.product; }
  get order() { return this.client.order; }

  async $queryRaw<T = unknown>(query: TemplateStringsArray | string, ...values: unknown[]): Promise<T> {
    if (typeof this.client.$queryRaw === "function") {
      const result = await this.client.$queryRaw(query as TemplateStringsArray, ...values);
      return result as unknown as T;
    }
    return [] as unknown as T;
  }

  async $executeRaw(query: TemplateStringsArray | string, ...values: unknown[]): Promise<number> {
    if (typeof this.client.$executeRaw === "function") {
      const result = await this.client.$executeRaw(query as TemplateStringsArray, ...values);
      return typeof result === "number" ? result : 0;
    }
    return 0;
  }

  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number> {
    if (typeof this.client.$executeRawUnsafe === "function") {
      return this.client.$executeRawUnsafe(query, ...values);
    }
    return Promise.resolve(0);
  }
}