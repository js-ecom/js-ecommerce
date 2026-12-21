import { Injectable, BadRequestException } from "@nestjs/common";
import Stripe from "stripe";

export type SubscriptionPlan = "FREE" | "PRO" | "ENTERPRISE";

@Injectable()
export class SubscriptionService {
  private readonly stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-11-18.endive",
  });

  async createCheckoutSession(params: {
    storeId: string;
    email: string;
    plan: Exclude<SubscriptionPlan, "FREE">;
    successUrl?: string;
    cancelUrl?: string;
  }) {
    try {
      const priceId =
        params.plan === "ENTERPRISE"
          ? process.env.STRIPE_ENTERPRISE_PRICE_ID ||
            "price_mock_enterprise_tier"
          : process.env.STRIPE_PRO_PRICE_ID || "price_mock_pro_tier";

      const session = await this.stripe.checkout.sessions.create({
        mode: "subscription",
        customer_email: params.email,
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: { storeId: params.storeId, plan: params.plan },
        success_url:
          params.successUrl ||
          `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/dashboard?subscription=success`,
        cancel_url:
          params.cancelUrl ||
          `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/pricing?canceled=true`,
      });

      return { checkoutUrl: session.url, sessionId: session.id };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown Stripe error";
      throw new BadRequestException(
        `Failed to create checkout session: ${message}`,
      );
    }
  }

  async handleStripeWebhook(rawBody: Buffer, signature: string) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event: Stripe.Event;

    if (webhookSecret) {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } else {
      event = JSON.parse(rawBody.toString("utf8")) as Stripe.Event;
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(
          `[Subscription] Store ${session.metadata?.storeId} activated plan ${session.metadata?.plan || "PRO"}`,
        );
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        console.warn(`[Subscription] Payment failed for invoice ${invoice.id}`);
        break;
      }
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        console.log(`[Subscription] Subscription canceled: ${subscription.id}`);
        break;
      }
      default:
        break;
    }

    return { received: true };
  }
}
