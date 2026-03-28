import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { OrderRepository } from './order.repository';
import { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { OrderWithItems, OrderStatus, OrderStatusHistory } from './order.model';
import { NotFoundError, BadRequestError, ForbiddenError } from '../../shared/errors/AppError';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { logger } from '../../config/logger';

const VALID_TRANSITIONS: Record<string, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
};

@injectable()
export class OrderService {
  constructor(
    @inject(OrderRepository) private repo: OrderRepository,
    @inject(DI_TOKENS.Pool) private pool: Pool,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {}

  async getById(id: UUID, customerId?: UUID): Promise<OrderWithItems> {
    const order = await this.repo.findById(id);
    if (!order) {
      throw new NotFoundError('Order', id);
    }

    if (customerId && order.customer_id !== customerId) {
      throw new ForbiddenError('You do not have access to this order');
    }

    return order;
  }

  async getByOrderNumber(orderNumber: string): Promise<OrderWithItems> {
    const order = await this.repo.findByOrderNumber(orderNumber);
    if (!order) {
      throw new NotFoundError('Order', orderNumber);
    }
    return order;
  }

  async listByCustomer(
    customerId: UUID,
    pagination: PaginationParams
  ): Promise<PaginatedResult<OrderWithItems>> {
    return this.repo.findByCustomerId(customerId, pagination);
  }

  async listAll(
    filters: {
      status?: string;
      customerId?: UUID;
      dateFrom?: string;
      dateTo?: string;
    },
    pagination: PaginationParams
  ): Promise<PaginatedResult<OrderWithItems>> {
    return this.repo.findAll(filters, pagination);
  }

  async updateStatus(
    orderId: UUID,
    newStatus: OrderStatus,
    changedBy?: UUID,
    note?: string
  ): Promise<OrderWithItems> {
    const order = await this.repo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }

    const currentStatus = order.status as OrderStatus;
    const allowed = VALID_TRANSITIONS[currentStatus];

    if (!allowed || !allowed.includes(newStatus)) {
      throw new BadRequestError(
        `Cannot transition order from '${currentStatus}' to '${newStatus}'`
      );
    }

    await this.repo.updateStatus(orderId, newStatus);
    await this.repo.addStatusHistory(
      orderId,
      currentStatus,
      newStatus,
      changedBy,
      note
    );

    // Emit status-specific events
    const eventMap: Partial<Record<OrderStatus, string>> = {
      [OrderStatus.CONFIRMED]: EventTypes.ORDER_CONFIRMED,
      [OrderStatus.SHIPPED]: EventTypes.ORDER_SHIPPED,
      [OrderStatus.DELIVERED]: EventTypes.ORDER_DELIVERED,
      [OrderStatus.CANCELLED]: EventTypes.ORDER_CANCELLED,
    };

    const eventType = eventMap[newStatus];
    if (eventType) {
      this.eventBus.emit(eventType, {
        orderId,
        orderNumber: order.order_number,
        customerId: order.customer_id,
        fromStatus: currentStatus,
        toStatus: newStatus,
      });
    }

    logger.info(
      { orderId, fromStatus: currentStatus, toStatus: newStatus },
      'Order status updated'
    );

    return this.getById(orderId);
  }

  async cancelOrder(orderId: UUID, customerId?: UUID): Promise<OrderWithItems> {
    const order = await this.repo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }

    if (customerId && order.customer_id !== customerId) {
      throw new ForbiddenError('You do not have access to this order');
    }

    const currentStatus = order.status as OrderStatus;

    if (
      currentStatus !== OrderStatus.PENDING &&
      currentStatus !== OrderStatus.CONFIRMED
    ) {
      throw new BadRequestError(
        `Cannot cancel order with status '${currentStatus}'. Only pending or confirmed orders can be cancelled.`
      );
    }

    // Release reserved inventory
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1`,
        [orderId]
      );

      // Release inventory for each item
      for (const item of order.items) {
        await client.query(
          `UPDATE inventory_items
           SET reserved = GREATEST(reserved - $2, 0), updated_at = NOW()
           WHERE variant_id = $1`,
          [item.variant_id, item.quantity]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    await this.repo.addStatusHistory(
      orderId,
      currentStatus,
      OrderStatus.CANCELLED,
      customerId || undefined,
      'Order cancelled'
    );

    this.eventBus.emit(EventTypes.ORDER_CANCELLED, {
      orderId,
      orderNumber: order.order_number,
      customerId: order.customer_id,
      fromStatus: currentStatus,
      toStatus: OrderStatus.CANCELLED,
    });

    logger.info({ orderId }, 'Order cancelled');

    return this.getById(orderId);
  }

  async refund(
    orderId: UUID,
    amount?: number,
    reason?: string
  ): Promise<OrderWithItems> {
    const order = await this.repo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }

    const refundAmount = amount || Number(order.grand_total);

    if (refundAmount <= 0 || refundAmount > Number(order.grand_total)) {
      throw new BadRequestError(
        `Refund amount must be between 0 and ${order.grand_total}`
      );
    }

    // Create refund payment record
    await this.pool.query(
      `INSERT INTO payments (order_id, provider, status, amount, currency)
       SELECT provider, provider, 'refunded', $2, currency
       FROM payments
       WHERE order_id = $1
       LIMIT 1`,
      [orderId, -refundAmount]
    );

    // Update order status to refunded
    const currentStatus = order.status as OrderStatus;
    await this.repo.updateStatus(orderId, OrderStatus.REFUNDED);
    await this.repo.addStatusHistory(
      orderId,
      currentStatus,
      OrderStatus.REFUNDED,
      undefined,
      reason || `Refund of ${refundAmount}`
    );

    // Release inventory if not already shipped/delivered
    if (
      currentStatus === OrderStatus.PENDING ||
      currentStatus === OrderStatus.CONFIRMED ||
      currentStatus === OrderStatus.PROCESSING
    ) {
      for (const item of order.items) {
        await this.pool.query(
          `UPDATE inventory_items
           SET reserved = GREATEST(reserved - $2, 0), updated_at = NOW()
           WHERE variant_id = $1`,
          [item.variant_id, item.quantity]
        );
      }
    }

    this.eventBus.emit(EventTypes.PAYMENT_REFUNDED, {
      orderId,
      orderNumber: order.order_number,
      customerId: order.customer_id,
      amount: refundAmount,
    });

    logger.info({ orderId, refundAmount }, 'Order refunded');

    return this.getById(orderId);
  }

  async getStatusHistory(orderId: UUID): Promise<OrderStatusHistory[]> {
    const order = await this.repo.findById(orderId);
    if (!order) {
      throw new NotFoundError('Order', orderId);
    }
    return this.repo.getStatusHistory(orderId);
  }

  async countByStatus(): Promise<Record<string, number>> {
    return this.repo.countByStatus();
  }
}
