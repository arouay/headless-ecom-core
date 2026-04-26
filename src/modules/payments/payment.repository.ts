import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { Payment, PaymentStatus, PaymentProvider } from './payment.model';
import type { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { getOffset, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class PaymentRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findById(id: UUID): Promise<Payment | null> {
    const { rows } = await this.pool.query<Payment>(`SELECT * FROM payments WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  async findByOrderId(orderId: UUID): Promise<Payment | null> {
    const { rows } = await this.pool.query<Payment>(
      `SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [orderId],
    );
    return rows[0] || null;
  }

  async findByProviderId(providerPaymentId: string): Promise<Payment | null> {
    const { rows } = await this.pool.query<Payment>(`SELECT * FROM payments WHERE provider_payment_id = $1`, [
      providerPaymentId,
    ]);
    return rows[0] || null;
  }

  async create(data: {
    order_id: UUID;
    provider: PaymentProvider;
    status: PaymentStatus;
    amount: number;
    currency: string;
  }): Promise<Payment> {
    const { rows } = await this.pool.query<Payment>(
      `INSERT INTO payments (order_id, provider, status, amount, currency)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.order_id, data.provider, data.status, data.amount, data.currency],
    );
    return rows[0];
  }

  async updateStatus(id: UUID, status: PaymentStatus): Promise<void> {
    await this.pool.query(`UPDATE payments SET status = $2, updated_at = NOW() WHERE id = $1`, [id, status]);
  }

  async updateProviderResponse(
    id: UUID,
    providerPaymentId: string,
    providerResponse: Record<string, unknown>,
  ): Promise<void> {
    await this.pool.query(
      `UPDATE payments
       SET provider_payment_id = $2, provider_response = $3, updated_at = NOW()
       WHERE id = $1`,
      [id, providerPaymentId, JSON.stringify(providerResponse)],
    );
  }

  async updateRefundedAmount(id: UUID, refundedAmount: number): Promise<void> {
    await this.pool.query(`UPDATE payments SET refunded_amount = $2, updated_at = NOW() WHERE id = $1`, [
      id,
      refundedAmount,
    ]);
  }

  async findOrderById(
    orderId: UUID,
  ): Promise<{ id: UUID; customer_id: UUID; grand_total: string; status: string; currency: string } | null> {
    const { rows } = await this.pool.query<{
      id: UUID;
      customer_id: UUID;
      grand_total: string;
      status: string;
      currency: string;
    }>(`SELECT id, customer_id, grand_total, status, currency FROM orders WHERE id = $1`, [orderId]);
    return rows[0] || null;
  }

  async updateOrderStatus(orderId: UUID, status: string): Promise<void> {
    await this.pool.query(`UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1`, [orderId, status]);
  }

  async insertOrderStatusHistory(orderId: UUID, toStatus: string, note: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO order_status_history (order_id, from_status, to_status, note)
       SELECT id, status, $2, $3 FROM orders WHERE id = $1`,
      [orderId, toStatus, note],
    );
  }

  async listAll(
    filters: {
      status?: string;
      provider?: string;
      orderId?: UUID;
      dateFrom?: string;
      dateTo?: string;
    },
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Payment>> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.status) {
      conditions.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }
    if (filters.provider) {
      conditions.push(`provider = $${paramIndex++}`);
      params.push(filters.provider);
    }
    if (filters.orderId) {
      conditions.push(`order_id = $${paramIndex++}`);
      params.push(filters.orderId);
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

    const { rows: countRows } = await this.pool.query(`SELECT COUNT(*) AS total FROM payments ${whereClause}`, params);
    const total = parseInt(countRows[0].total, 10);

    const { rows } = await this.pool.query<Payment>(
      `SELECT * FROM payments ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, pagination.limit, offset],
    );

    return buildPaginatedResult(rows, total, pagination);
  }
}
