import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { PaymentRepository } from './payment.repository';
import { StripeProvider } from './providers/stripe.provider';
import { PayPalProvider } from './providers/paypal.provider';
import { IPaymentProvider } from './providers/paymentProvider.interface';
import { Payment, PaymentStatus, PaymentProvider as PaymentProviderType } from './payment.model';
import { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { logger } from '../../config/logger';

@injectable()
export class PaymentService {
  private providers: Map<string, IPaymentProvider>;

  constructor(
    @inject(PaymentRepository) private repo: PaymentRepository,
    @inject(StripeProvider) private stripeProvider: StripeProvider,
    @inject(PayPalProvider) private paypalProvider: PayPalProvider,
    @inject(DI_TOKENS.Pool) private pool: Pool,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {
    this.providers = new Map<string, IPaymentProvider>([
      ['stripe', this.stripeProvider],
      ['paypal', this.paypalProvider],
    ]);
  }

  private getProvider(name: string): IPaymentProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new BadRequestError(`Unsupported payment provider: ${name}`);
    }
    return provider;
  }

  async createPaymentIntent(
    orderId: UUID,
    providerName?: PaymentProviderType,
    metadata?: Record<string, string>
  ): Promise<{ payment: Payment; clientSecret?: string; approvalUrl?: string }> {
    // Look up order
    const { rows: orderRows } = await this.pool.query(
      `SELECT id, grand_total, status FROM orders WHERE id = $1`,
      [orderId]
    );

    if (orderRows.length === 0) {
      throw new NotFoundError('Order', orderId);
    }

    const order = orderRows[0];

    if (order.status !== 'pending') {
      throw new BadRequestError(`Cannot create payment intent for order with status '${order.status}'`);
    }

    // Check if payment already exists
    let payment = await this.repo.findByOrderId(orderId);
    const selectedProvider = providerName || (payment?.provider as PaymentProviderType) || 'stripe';
    const provider = this.getProvider(selectedProvider);

    if (!payment) {
      payment = await this.repo.create({
        order_id: orderId,
        provider: selectedProvider,
        status: 'pending',
        amount: Number(order.grand_total),
        currency: 'MAD',
      });
    }

    const result = await provider.createPaymentIntent({
      orderId,
      amount: Number(order.grand_total),
      currency: 'MAD',
      metadata,
    });

    await this.repo.updateProviderResponse(payment.id, result.providerPaymentId, {
      clientSecret: result.clientSecret,
      approvalUrl: result.approvalUrl,
      status: result.status,
    });

    await this.repo.updateStatus(payment.id, 'requires_action');

    const updatedPayment = await this.repo.findById(payment.id);

    return {
      payment: updatedPayment!,
      clientSecret: result.clientSecret,
      approvalUrl: result.approvalUrl,
    };
  }

  async handleStripeWebhook(payload: Buffer, signature: string): Promise<void> {
    const provider = this.getProvider('stripe') as StripeProvider;

    if (!provider.verifyWebhookSignature(payload, signature)) {
      throw new BadRequestError('Invalid Stripe webhook signature');
    }

    const eventData = provider.parseWebhookEvent(payload);
    await this.processWebhookEvent(eventData, 'stripe');
  }

  async handlePayPalWebhook(payload: Buffer, signature: string): Promise<void> {
    const provider = this.getProvider('paypal') as PayPalProvider;

    if (!provider.verifyWebhookSignature(payload, signature)) {
      throw new BadRequestError('Invalid PayPal webhook signature');
    }

    const eventData = provider.parseWebhookEvent(payload);
    await this.processWebhookEvent(eventData, 'paypal');
  }

  private async processWebhookEvent(
    eventData: { type: string; providerPaymentId: string; amount?: number; metadata?: Record<string, string> },
    providerName: string
  ): Promise<void> {
    const payment = await this.repo.findByProviderId(eventData.providerPaymentId);
    if (!payment) {
      logger.warn(
        { providerPaymentId: eventData.providerPaymentId, provider: providerName },
        'Payment not found for webhook event'
      );
      return;
    }

    let newStatus: PaymentStatus;
    let orderStatus: string | null = null;
    let eventType: string | null = null;

    switch (eventData.type) {
      case 'payment.succeeded':
        newStatus = 'succeeded';
        orderStatus = 'confirmed';
        eventType = EventTypes.PAYMENT_SUCCEEDED;
        break;
      case 'payment.failed':
        newStatus = 'failed';
        eventType = EventTypes.PAYMENT_FAILED;
        break;
      case 'payment.refunded':
        newStatus = 'refunded';
        orderStatus = 'refunded';
        eventType = EventTypes.PAYMENT_REFUNDED;
        break;
      case 'payment.cancelled':
        newStatus = 'cancelled';
        break;
      default:
        logger.warn({ type: eventData.type }, 'Unknown webhook event type');
        return;
    }

    await this.repo.updateStatus(payment.id, newStatus);

    if (orderStatus) {
      await this.pool.query(
        `UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1`,
        [payment.order_id, orderStatus]
      );

      await this.pool.query(
        `INSERT INTO order_status_history (order_id, from_status, to_status, note)
         SELECT id, status, $2, $3 FROM orders WHERE id = $1`,
        [payment.order_id, orderStatus, `Payment ${eventData.type} via ${providerName}`]
      );
    }

    if (eventType) {
      this.eventBus.emit(eventType, {
        paymentId: payment.id,
        orderId: payment.order_id,
        provider: providerName,
        amount: eventData.amount,
      });
    }

    logger.info(
      { paymentId: payment.id, orderId: payment.order_id, type: eventData.type, provider: providerName },
      'Webhook event processed'
    );
  }

  async getByOrderId(orderId: UUID): Promise<Payment> {
    const payment = await this.repo.findByOrderId(orderId);
    if (!payment) {
      throw new NotFoundError('Payment for order', orderId);
    }
    return payment;
  }

  async getById(id: UUID): Promise<Payment> {
    const payment = await this.repo.findById(id);
    if (!payment) {
      throw new NotFoundError('Payment', id);
    }
    return payment;
  }

  async refund(paymentId: UUID, amountCentimes?: number): Promise<Payment> {
    const payment = await this.repo.findById(paymentId);
    if (!payment) {
      throw new NotFoundError('Payment', paymentId);
    }

    if (payment.status !== 'succeeded') {
      throw new BadRequestError(`Cannot refund payment with status '${payment.status}'`);
    }

    if (!payment.provider_payment_id) {
      throw new BadRequestError('Payment has no provider payment ID');
    }

    const provider = this.getProvider(payment.provider);
    const result = await provider.refundPayment(payment.provider_payment_id, amountCentimes);

    const refundedTotal = Number(payment.refunded_amount || 0) + result.amount;
    const isFullRefund = refundedTotal >= Number(payment.amount);

    await this.repo.updateRefundedAmount(payment.id, refundedTotal);
    await this.repo.updateStatus(
      payment.id,
      isFullRefund ? 'refunded' : 'partially_refunded'
    );

    this.eventBus.emit(EventTypes.PAYMENT_REFUNDED, {
      paymentId: payment.id,
      orderId: payment.order_id,
      provider: payment.provider,
      amount: result.amount,
      refundId: result.providerRefundId,
    });

    logger.info(
      { paymentId: payment.id, refundAmount: result.amount },
      'Payment refunded'
    );

    return (await this.repo.findById(paymentId))!;
  }

  async listAll(
    filters: {
      status?: string;
      provider?: string;
      orderId?: UUID;
      dateFrom?: string;
      dateTo?: string;
    },
    pagination: PaginationParams
  ): Promise<PaginatedResult<Payment>> {
    return this.repo.listAll(filters, pagination);
  }
}
