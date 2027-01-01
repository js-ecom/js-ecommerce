import { Module } from '@nestjs/common';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ExtensionsModule } from './modules/extensions/extensions.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { ShippingModule } from './modules/shipping/shipping.module';
import { PaymentModule } from './modules/payment/payment.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { PosModule } from './modules/pos/pos.module';
import { AiModule } from './modules/ai/ai.module';
import { AiAdminModule } from './ai-admin/ai-admin.module';
import { SubscriptionModule } from './modules/subscription/subscription.module';

@Module({
  imports: [
    PrismaModule,       // Global database connection pool
    AuthModule,         
    CatalogModule,
    ExtensionsModule,
    TenantsModule,   
    ShippingModule,     
    PaymentModule,
    ComplianceModule,
    PosModule,     
    AiModule,
    AiAdminModule,           
    SubscriptionModule, 
  ],
})
export class AppModule {}
