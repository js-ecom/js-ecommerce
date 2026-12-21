import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from "@nestjs/common";
import { db, Prisma } from "@jsecommerce/database";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  public readonly client = db;

  user = this.client.user;
  authenticator = this.client.authenticator;
  oauthAccount = this.client.oAuthAccount;
  businessEntity = this.client.businessEntity;
  store = this.client.store;
  storePage = this.client.storePage;
  formDefinition = this.client.formDefinition;
  formSubmission = this.client.formSubmission;
  extensionApp = this.client.extensionApp;
  installedExtension = this.client.installedExtension;
  product = this.client.product;
  order = this.client.order;
  orderItem = this.client.orderItem;

  $transaction<R>(
    fn: (tx: Prisma.TransactionClient) => Promise<R>,
    options?: {
      maxWait?: number;
      timeout?: number;
      isolationLevel?:
        "ReadUncommitted" | "ReadCommitted" | "RepeatableRead" | "Serializable";
    },
  ): Promise<R> {
    return this.client.$transaction(fn, options);
  }

  $queryRaw: typeof db.$queryRaw = (...args: Parameters<typeof db.$queryRaw>) =>
    this.client.$queryRaw(...args);

  $executeRaw: typeof db.$executeRaw = (
    ...args: Parameters<typeof db.$executeRaw>
  ) => this.client.$executeRaw(...args);

  $executeRawUnsafe: typeof db.$executeRawUnsafe = (
    ...args: Parameters<typeof db.$executeRawUnsafe>
  ) => this.client.$executeRawUnsafe(...args);

  async onModuleInit() {
    try {
      await this.client.$connect();
      this.logger.log("Connected to PostgreSQL & pgvector database.");
    } catch (error) {
      this.logger.error("Failed to connect to the database:", error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
    this.logger.log("Disconnected from PostgreSQL database.");
  }
}
