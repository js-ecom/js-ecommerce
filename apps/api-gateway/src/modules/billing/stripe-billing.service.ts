import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import Stripe from 'stripe';
import {
  BillingPlanTier,
  getBillingPlanConfig,
  listConfiguredPlans,
  resolveTierFromPriceId,
} from './billing.plans';

@Injectable()
export class StripeBillingService {
  private stripeClient: Stripe | null = null;

  private getStripe(): Stripe {
    if (this.stripeClient) return this.stripeClient;

    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey) {
      throw new InternalServerErrorException('STRIPE_SECRET_KEY is not configured.');
    }

    this.stripeClient = new Stripe(secretKey);
    return this.stripeClient;
  }

  getPlans() {
    return { plans: listConfiguredPlans() };
  }

  async createCheckoutSession(input: {
    plan: BillingPlanTier;
    storeId: string;
    customerEmail?: string;
    customerId?: string;
    successUrl: string;
    cancelUrl: string;
  }) {
    const planConfig = getBillingPlanConfig(input.plan);

    if (process.env.NODE_ENV === 'production' && planConfig.priceId.includes('local_dev')) {
      throw new InternalServerErrorException(
        `${planConfig.priceEnvKey} is still set to a local_dev placeholder.`,
      );
    }

    const stripe = this.getStripe();

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: planConfig.priceId, quantity: 1 }],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      ...(input.customerId
        ? { customer: input.customerId }
        : input.customerEmail
          ? { customer_email: input.customerEmail }
          : {}),
      metadata: {
        storeId: input.storeId,
        plan: planConfig.tier,
      },
      subscription_data: {
        metadata: {
          storeId: input.storeId,
          plan: planConfig.tier,
        },
      },
    });

    return {
      sessionId: session.id,
      url: session.url,
      plan: planConfig.tier,
      priceId: planConfig.priceId,
    };
  }

  async createPortalSession(customerId: string, returnUrl: string) {
    const stripe = this.getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return { url: session.url };
  }

  handleWebhook(rawBody: Buffer | string, signature?: string) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      throw new InternalServerErrorException('STRIPE_WEBHOOK_SECRET is not configured.');
    }
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header.');
    }

    const stripe = this.getStripe();
    const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const storeId = session.metadata?.storeId ?? null;
        const plan = (session.metadata?.plan as BillingPlanTier | undefined) ?? null;
        return {
          received: true,
          eventType: event.type,
          storeId,
          plan,
          subscriptionId: session.subscription ?? null,
        };
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const priceId = sub.items.data[0]?.price?.id ?? null;
        const plan =
          (sub.metadata?.plan as BillingPlanTier | undefined) ?? resolveTierFromPriceId(priceId);
        return {
          received: true,
          eventType: event.type,
          storeId: sub.metadata?.storeId ?? null,
          plan,
          status: event.type === 'customer.subscription.deleted' ? 'canceled' : sub.status,
        };
      }
      default:
        return { received: true, eventType: event.type };
    }
  }
}
