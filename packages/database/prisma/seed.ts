import { PrismaClient, SubscriptionPlan, PaymentRail, OrderStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting JSEcommerce database seed...');

  // 1. Ensure pgvector extension is active
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);

  // 2. Seed Multi-Tenant Stores (Free Tier & Pro Tier)
  const freeStore = await prisma.store.upsert({
    where: { slug: 'starter-digital-goods' },
    update: {},
    create: {
      name: 'Starter Digital Goods',
      slug: 'starter-digital-goods',
      ownerEmail: 'founder@startergoods.io',
      plan: SubscriptionPlan.FREE,
    },
  });

  const proStore = await prisma.store.upsert({
    where: { slug: 'js-hardware-s3-store' },
    update: {},
    create: {
      name: 'JS Hardware S3 & SaaS',
      slug: 'js-hardware-s3-store',
      ownerEmail: 'admin@jshardware.pi',
      plan: SubscriptionPlan.PRO,
      stripeCustomerId: 'cus_mock_pro_tenant_01',
      subscriptionId: 'sub_mock_pro_tenant_01',
    },
  });

  console.log(`✅ Created stores: "${freeStore.name}" (FREE) & "${proStore.name}" (PRO)`);

  // 3. Seed Products with 1536-dimension pgvector embeddings
  const sampleProducts = [
    {
      id: 'prod_seed_01',
      storeId: proStore.id,
      title: 'Air-Gapped Hardware Wallet DevKit',
      description: 'ESP32-S3 based cold storage signer with ATECC608A secure element and offline QR code signing.',
      price: 129.00,
      stock: 45,
    },
    {
      id: 'prod_seed_02',
      storeId: proStore.id,
      title: 'Next.js 16 Multi-Tenant SaaS Starter',
      description: 'Production Turborepo boilerplate with Stripe, UPI, and Web3 checkout rails pre-wired.',
      price: 99.00,
      stock: 999,
    },
    {
      id: 'prod_seed_03',
      storeId: freeStore.id,
      title: 'Minimalist UI Figma Design System',
      description: 'Complete component kit for modern e-commerce storefronts and mobile POS terminals.',
      price: 29.00,
      stock: 500,
    },
  ];

  // Generate a normalized mock 1536-dim vector for local semantic search testing
  const mockVector = `[${Array(1536).fill(0.015).join(',')}]`;

  for (const product of sampleProducts) {
    await prisma.$executeRaw`
      INSERT INTO "Product" ("id", "storeId", "title", "description", "price", "stock", "embedding", "createdAt", "updatedAt")
      VALUES (
        ${product.id},
        ${product.storeId},
        ${product.title},
        ${product.description},
        ${product.price},
        ${product.stock},
        ${mockVector}::vector,
        NOW(),
        NOW()
      )
      ON CONFLICT ("id") DO UPDATE SET
        "title" = EXCLUDED."title",
        "price" = EXCLUDED."price",
        "stock" = EXCLUDED."stock",
        "updatedAt" = NOW();
    `;
  }

  console.log(`✅ Seeded ${sampleProducts.length} products with pgvector embeddings.`);

  // 4. Seed Sample Customer & Multi-Rail Order
  const customer = await prisma.customer.create({
    data: {
      storeId: proStore.id,
      email: 'sk.dev@example.in',
      name: 'SK',
    },
  });

  await prisma.order.create({
    data: {
      storeId: proStore.id,
      customerId: customer.id,
      status: OrderStatus.PAID,
      totalAmount: 129.00,
      currency: 'USD',
      paymentRail: PaymentRail.UPI,
      paymentRef: 'TXN_UPI_9445058500',
      items: {
        create: [
          {
            productId: 'prod_seed_01',
            quantity: 1,
            price: 129.00,
          },
        ],
      },
    },
  });

  console.log('✅ Seeded sample customer and paid UPI order.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
