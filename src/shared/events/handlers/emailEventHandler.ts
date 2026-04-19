import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import type { EventBus } from '../eventBus';
import { EventTypes } from '../eventTypes';
import { DI_TOKENS } from '../../../container';
import { NotificationService } from '../../../modules/notifications/notification.service';
import { enqueueEmailDelivery } from '../../../jobs/emailDelivery.job';
import { logger } from '../../../config/logger';

interface CustomerRegisteredEvent {
  customerId: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface OrderEvent {
  orderId: string;
  orderNumber: string;
  customerId: string;
  fromStatus?: string;
  toStatus?: string;
  grandTotal?: number;
}

interface PaymentEvent {
  paymentId: string;
  orderId: string;
  provider: string;
  amount?: number;
  refundId?: string;
}

interface ShipmentEvent {
  shipmentId: string;
  orderId: string;
  carrier?: string;
  trackingNumber?: string;
  status?: string;
}

@injectable()
export class EmailEventHandler {
  constructor(
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
    @inject(DI_TOKENS.Pool) private pool: Pool,
    @inject(NotificationService) private notificationService: NotificationService,
  ) {}

  register(): void {
    this.eventBus.onEvent(EventTypes.CUSTOMER_REGISTERED, (data: CustomerRegisteredEvent) =>
      this.onCustomerRegistered(data),
    );

    this.eventBus.onEvent(EventTypes.ORDER_PLACED, (data: OrderEvent) =>
      this.onOrderPlaced(data),
    );

    this.eventBus.onEvent(EventTypes.ORDER_CONFIRMED, (data: OrderEvent) =>
      this.onOrderConfirmed(data),
    );

    this.eventBus.onEvent(EventTypes.ORDER_SHIPPED, (data: OrderEvent) =>
      this.onOrderShipped(data),
    );

    this.eventBus.onEvent(EventTypes.ORDER_DELIVERED, (data: OrderEvent) =>
      this.onOrderDelivered(data),
    );

    this.eventBus.onEvent(EventTypes.ORDER_CANCELLED, (data: OrderEvent) =>
      this.onOrderCancelled(data),
    );

    this.eventBus.onEvent(EventTypes.PAYMENT_FAILED, (data: PaymentEvent) =>
      this.onPaymentFailed(data),
    );

    this.eventBus.onEvent(EventTypes.PAYMENT_REFUNDED, (data: PaymentEvent) =>
      this.onPaymentRefunded(data),
    );

    this.eventBus.onEvent(EventTypes.SHIPMENT_CREATED, (data: ShipmentEvent) =>
      this.onShipmentCreated(data),
    );

    logger.info('Email event handlers registered');
  }

  private async onCustomerRegistered(data: CustomerRegisteredEvent): Promise<void> {
    await this.sendEmail('welcome', data.customerId, data.email, {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
    });
  }

  private async onOrderPlaced(data: OrderEvent): Promise<void> {
    const order = await this.getOrderWithItems(data.orderId);
    if (!order) return;

    await this.sendEmail('order_confirmation', data.customerId, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      grandTotal: this.formatCurrency(order.grand_total, order.currency),
      subtotal: this.formatCurrency(order.subtotal, order.currency),
      shippingTotal: this.formatCurrency(order.shipping_total, order.currency),
      taxAmount: this.formatCurrency(order.tax_amount, order.currency),
      discountAmount: this.formatCurrency(order.discount_amount, order.currency),
      currency: order.currency,
      itemsHtml: this.buildOrderItemsHtml(order.items, order.currency),
      shippingAddress: this.formatAddress(order.shipping_address),
    });
  }

  private async onOrderConfirmed(data: OrderEvent): Promise<void> {
    const order = await this.getOrderWithItems(data.orderId);
    if (!order) return;

    await this.sendEmail('payment_confirmed', data.customerId, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      grandTotal: this.formatCurrency(order.grand_total, order.currency),
      currency: order.currency,
      itemsHtml: this.buildOrderItemsHtml(order.items, order.currency),
      subtotal: this.formatCurrency(order.subtotal, order.currency),
      shippingTotal: this.formatCurrency(order.shipping_total, order.currency),
      taxAmount: this.formatCurrency(order.tax_amount, order.currency),
      discountAmount: this.formatCurrency(order.discount_amount, order.currency),
      shippingAddress: this.formatAddress(order.shipping_address),
      invoiceUrl: `/account/orders/${data.orderId}`,
    });
  }

  private async onOrderShipped(data: OrderEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    const shipment = await this.getShipmentByOrderId(data.orderId);

    await this.sendEmail('order_shipped', data.customerId, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      carrier: shipment?.carrier || 'N/A',
      trackingNumber: shipment?.tracking_number || 'N/A',
    });
  }

  private async onOrderDelivered(data: OrderEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    await this.sendEmail('order_delivered', data.customerId, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
    });
  }

  private async onOrderCancelled(data: OrderEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    await this.sendEmail('order_cancelled', data.customerId, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      grandTotal: this.formatCurrency(order.grand_total, order.currency),
      currency: order.currency,
    });
  }

  private async onPaymentFailed(data: PaymentEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    await this.sendEmail('payment_failed', order.customer_id, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      grandTotal: this.formatCurrency(order.grand_total, order.currency),
      currency: order.currency,
    });
  }

  private async onPaymentRefunded(data: PaymentEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    await this.sendEmail('refund_confirmation', order.customer_id, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      refundAmount: data.amount ? this.formatCurrency(data.amount, order.currency) : 'N/A',
      currency: order.currency,
    });
  }

  private async onShipmentCreated(data: ShipmentEvent): Promise<void> {
    const order = await this.getOrderBasic(data.orderId);
    if (!order) return;

    await this.sendEmail('shipment_created', order.customer_id, order.customer_email, {
      firstName: order.first_name,
      orderNumber: order.order_number,
      carrier: data.carrier || 'N/A',
      trackingNumber: data.trackingNumber || 'N/A',
    });
  }

  // --- Helpers ---

  private async sendEmail(
    templateName: string,
    customerId: string,
    recipient: string,
    variables: Record<string, string>,
  ): Promise<void> {
    try {
      const notification = await this.notificationService.sendNotification({
        templateName,
        customerId,
        channel: 'email',
        recipient,
        variables,
      });

      await enqueueEmailDelivery({
        notificationId: notification.id,
        to: recipient,
        subject: notification.subject,
        html: notification.body,
      });

      logger.info(
        { templateName, customerId, recipient, notificationId: notification.id },
        'Email enqueued',
      );
    } catch (err) {
      logger.error({ err, templateName, customerId, recipient }, 'Failed to enqueue email');
    }
  }

  private async getOrderWithItems(orderId: string) {
    const { rows: orders } = await this.pool.query(
      `SELECT o.*, c.first_name, c.last_name
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.id = $1`,
      [orderId],
    );
    if (orders.length === 0) return null;

    const { rows: items } = await this.pool.query(
      `SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at ASC`,
      [orderId],
    );

    return { ...orders[0], items };
  }

  private async getOrderBasic(orderId: string) {
    const { rows } = await this.pool.query(
      `SELECT o.*, c.first_name, c.last_name
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.id = $1`,
      [orderId],
    );
    return rows[0] || null;
  }

  private async getShipmentByOrderId(orderId: string) {
    const { rows } = await this.pool.query(
      `SELECT * FROM shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [orderId],
    );
    return rows[0] || null;
  }

  private formatCurrency(amount: number | string, currency: string): string {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(num);
  }

  private buildOrderItemsHtml(items: any[], currency: string): string {
    if (!items || items.length === 0) return '<p>No items</p>';

    const rows = items
      .map(
        (item) =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #eee;">${item.product_name}${item.variant_name ? ` - ${item.variant_name}` : ''}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${this.formatCurrency(item.unit_price, currency)}</td>
            <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${this.formatCurrency(item.total, currency)}</td>
          </tr>`,
      )
      .join('');

    return `<table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="background:#f5f5f5;">
          <th style="padding:8px;text-align:left;">Product</th>
          <th style="padding:8px;text-align:center;">Qty</th>
          <th style="padding:8px;text-align:right;">Price</th>
          <th style="padding:8px;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
  }

  private formatAddress(address: any): string {
    if (!address) return 'N/A';
    const parts = [
      address.address_line1,
      address.address_line2,
      [address.city, address.province, address.postal_code].filter(Boolean).join(', '),
      address.country_code,
    ].filter(Boolean);
    return parts.join('<br>');
  }
}
