import { injectable, inject } from 'tsyringe';
import type { Pool, PoolClient } from 'pg';
import { DI_TOKENS } from '../../container';
import type { Order, OrderItem, OrderStatusHistory, OrderWithItems, OrderStatus } from './order.model';
import type { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { getOffset, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class OrderRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findById(id: UUID): Promise<OrderWithItems | null> {
    const { rows: orderRows } = await this.pool.query<Order>(`SELECT * FROM orders WHERE id = $1`, [id]);

    if (orderRows.length === 0) return null;

    const order = orderRows[0];

    const { rows: items } = await this.pool.query<OrderItem>(
      `SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at ASC`,
      [id],
    );

    return { ...order, items };
  }

  async findByOrderNumber(orderNumber: string): Promise<OrderWithItems | null> {
    const { rows: orderRows } = await this.pool.query<Order>(`SELECT * FROM orders WHERE order_number = $1`, [
      orderNumber,
    ]);

    if (orderRows.length === 0) return null;

    const order = orderRows[0];

    const { rows: items } = await this.pool.query<OrderItem>(
      `SELECT * FROM order_items WHERE order_id = $1 ORDER BY created_at ASC`,
      [order.id],
    );

    return { ...order, items };
  }

  async findByCustomerId(customerId: UUID, pagination: PaginationParams): Promise<PaginatedResult<OrderWithItems>> {
    const offset = getOffset(pagination);

    const { rows: countRows } = await this.pool.query(`SELECT COUNT(*) AS total FROM orders WHERE customer_id = $1`, [
      customerId,
    ]);
    const total = parseInt(countRows[0].total, 10);

    const { rows: orders } = await this.pool.query<Order>(
      `SELECT * FROM orders
       WHERE customer_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [customerId, pagination.limit, offset],
    );

    // Fetch items for all orders in one query
    const orderIds = orders.map((o) => o.id);
    const itemsMap = new Map<UUID, OrderItem[]>();

    if (orderIds.length > 0) {
      const { rows: allItems } = await this.pool.query<OrderItem>(
        `SELECT * FROM order_items WHERE order_id = ANY($1) ORDER BY created_at ASC`,
        [orderIds],
      );

      for (const item of allItems) {
        const existing = itemsMap.get(item.order_id) || [];
        existing.push(item);
        itemsMap.set(item.order_id, existing);
      }
    }

    const ordersWithItems: OrderWithItems[] = orders.map((order) => ({
      ...order,
      items: itemsMap.get(order.id) || [],
    }));

    return buildPaginatedResult(ordersWithItems, total, pagination);
  }

  async findAll(
    filters: {
      status?: string;
      customerId?: UUID;
      dateFrom?: string;
      dateTo?: string;
    },
    pagination: PaginationParams,
  ): Promise<PaginatedResult<OrderWithItems>> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.status) {
      conditions.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }
    if (filters.customerId) {
      conditions.push(`customer_id = $${paramIndex++}`);
      params.push(filters.customerId);
    }
    if (filters.dateFrom) {
      conditions.push(`created_at >= $${paramIndex++}`);
      params.push(filters.dateFrom);
    }
    if (filters.dateTo) {
      conditions.push(`created_at <= $${paramIndex++}`);
      params.push(filters.dateTo);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows: countRows } = await this.pool.query(`SELECT COUNT(*) AS total FROM orders ${whereClause}`, params);
    const total = parseInt(countRows[0].total, 10);

    const { rows: orders } = await this.pool.query<Order>(
      `SELECT * FROM orders ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, pagination.limit, offset],
    );

    const orderIds = orders.map((o) => o.id);
    const itemsMap = new Map<UUID, OrderItem[]>();

    if (orderIds.length > 0) {
      const { rows: allItems } = await this.pool.query<OrderItem>(
        `SELECT * FROM order_items WHERE order_id = ANY($1) ORDER BY created_at ASC`,
        [orderIds],
      );

      for (const item of allItems) {
        const existing = itemsMap.get(item.order_id) || [];
        existing.push(item);
        itemsMap.set(item.order_id, existing);
      }
    }

    const ordersWithItems: OrderWithItems[] = orders.map((order) => ({
      ...order,
      items: itemsMap.get(order.id) || [],
    }));

    return buildPaginatedResult(ordersWithItems, total, pagination);
  }

  async updateStatus(id: UUID, status: OrderStatus): Promise<void> {
    await this.pool.query(`UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1`, [id, status]);
  }

  async addStatusHistory(
    orderId: UUID,
    fromStatus: OrderStatus | null,
    toStatus: OrderStatus,
    changedBy?: UUID,
    note?: string,
  ): Promise<OrderStatusHistory> {
    const { rows } = await this.pool.query<OrderStatusHistory>(
      `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [orderId, fromStatus, toStatus, changedBy || null, note || null],
    );
    return rows[0];
  }

  async getStatusHistory(orderId: UUID): Promise<OrderStatusHistory[]> {
    const { rows } = await this.pool.query<OrderStatusHistory>(
      `SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC`,
      [orderId],
    );
    return rows;
  }

  async countByStatus(): Promise<Record<string, number>> {
    const { rows } = await this.pool.query<{ status: string; count: string }>(
      `SELECT status, COUNT(*) AS count FROM orders GROUP BY status`,
    );

    const result: Record<string, number> = {};
    for (const row of rows) {
      result[row.status] = parseInt(row.count, 10);
    }
    return result;
  }

  // --- Transactional operations ---

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  async cancelOrderWithInventoryRelease(
    orderId: UUID,
    items: { variant_id: UUID; quantity: number }[],
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1`,
        [orderId],
      );

      for (const item of items) {
        await client.query(
          `UPDATE inventory_items
           SET reserved = GREATEST(reserved - $2, 0), updated_at = NOW()
           WHERE variant_id = $1`,
          [item.variant_id, item.quantity],
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async releaseInventoryForItems(items: { variant_id: UUID; quantity: number }[]): Promise<void> {
    for (const item of items) {
      await this.pool.query(
        `UPDATE inventory_items
         SET reserved = GREATEST(reserved - $2, 0), updated_at = NOW()
         WHERE variant_id = $1`,
        [item.variant_id, item.quantity],
      );
    }
  }

  async insertRefundPaymentRecord(orderId: UUID, refundAmount: number): Promise<void> {
    await this.pool.query(
      `INSERT INTO payments (order_id, provider, status, amount, currency)
       SELECT provider, provider, 'refunded', $2, currency
       FROM payments
       WHERE order_id = $1
       LIMIT 1`,
      [orderId, -refundAmount],
    );
  }
}
