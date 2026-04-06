import { injectable } from 'tsyringe';
import Stripe from 'stripe';
import { config } from '../../../config';
import type { IPaymentProvider } from './paymentProvider.interface';
import type {
  CreatePaymentIntentParams,
  PaymentIntentResult,
  CaptureResult,
  RefundResult,
  WebhookEventData,
} from '../payment.model';
import { BadRequestError } from '../../../shared/errors/AppError';

@injectable()
export class StripeProvider implements IPaymentProvider {
  readonly name = 'stripe';
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(config.stripe.secretKey, {
      apiVersion: '2024-06-20' as Stripe.LatestApiVersion,
    });
  }

  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntentResult> {
    const amountCentimes = Math.round(params.amount * 100);

    const intent = await this.stripe.paymentIntents.create({
      amount: amountCentimes,
      currency: params.currency.toLowerCase(),
      metadata: {
        orderId: params.orderId,
        ...params.metadata,
      },
      capture_method: 'automatic',
    });

    return {
      providerPaymentId: intent.id,
      clientSecret: intent.client_secret || undefined,
      status: intent.status,
    };
  }

  async capturePayment(providerPaymentId: string): Promise<CaptureResult> {
    const intent = await this.stripe.paymentIntents.capture(providerPaymentId);

    return {
      providerPaymentId: intent.id,
      status: intent.status,
      amount: intent.amount / 100,
    };
  }

  async refundPayment(providerPaymentId: string, amountCentimes?: number): Promise<RefundResult> {
    const refundParams: Stripe.RefundCreateParams = {
      payment_intent: providerPaymentId,
    };

    if (amountCentimes) {
      refundParams.amount = amountCentimes;
    }

    const refund = await this.stripe.refunds.create(refundParams);

    return {
      providerRefundId: refund.id,
      status: refund.status || 'succeeded',
      amount: (refund.amount || 0) / 100,
    };
  }

  verifyWebhookSignature(payload: Buffer, signature: string): boolean {
    try {
      this.stripe.webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
      return true;
    } catch {
      return false;
    }
  }

  parseWebhookEvent(payload: Buffer): WebhookEventData {
    let event: Stripe.Event;
    try {
      event = JSON.parse(payload.toString()) as Stripe.Event;
    } catch {
      throw new BadRequestError('Invalid webhook payload');
    }

    const typeMap: Record<string, WebhookEventData['type']> = {
      'payment_intent.succeeded': 'payment.succeeded',
      'payment_intent.payment_failed': 'payment.failed',
      'charge.refunded': 'payment.refunded',
      'payment_intent.canceled': 'payment.cancelled',
    };

    const mappedType = typeMap[event.type];
    if (!mappedType) {
      throw new BadRequestError(`Unhandled Stripe event type: ${event.type}`);
    }

    const data = event.data.object as Stripe.PaymentIntent;

    return {
      type: mappedType,
      providerPaymentId: data.id,
      amount: data.amount ? data.amount / 100 : undefined,
      metadata: (data.metadata as Record<string, string>) || undefined,
    };
  }
}
