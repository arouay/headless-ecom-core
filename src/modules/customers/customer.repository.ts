import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, PaginationParams } from '../../shared/types/common';
import { Customer, CustomerListItem } from './customer.model';
import { UpdateProfileInput, AdminUpdateCustomerInput } from './customer.validation';
import { getOffset } from '../../shared/utils/pagination';

@injectable()
export class CustomerRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findById(id: UUID): Promise<Omit<Customer, 'password_hash'> | null> {
    const { rows } = await this.pool.query(
      `SELECT id, email, first_name, last_name, phone, is_active, created_at, updated_at
       FROM customers WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async findByIdWithPassword(id: UUID): Promise<Customer | null> {
    const { rows } = await this.pool.query<Customer>(
      'SELECT * FROM customers WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async findAll(
    filters: { q?: string; isActive?: boolean },
    pagination: PaginationParams
  ): Promise<{ data: CustomerListItem[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (filters.q) {
      conditions.push(
        `(first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR email ILIKE $${idx})`
      );
      values.push(`%${filters.q}%`);
      idx++;
    }
    if (filters.isActive !== undefined) {
      conditions.push(`is_active = $${idx++}`);
      values.push(filters.isActive);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = getOffset(pagination);

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM customers ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query<CustomerListItem>(
      `SELECT id, email, first_name, last_name, phone, is_active, created_at
       FROM customers ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async update(id: UUID, data: UpdateProfileInput | AdminUpdateCustomerInput): Promise<Omit<Customer, 'password_hash'> | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const updatable = ['first_name', 'last_name', 'phone', 'is_active'] as const;

    for (const field of updatable) {
      if ((data as Record<string, unknown>)[field] !== undefined) {
        fields.push(`${field} = $${idx++}`);
        values.push((data as Record<string, unknown>)[field]);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.pool.query(
      `UPDATE customers SET ${fields.join(', ')} WHERE id = $${idx}
       RETURNING id, email, first_name, last_name, phone, is_active, created_at, updated_at`,
      values
    );
    return rows[0] || null;
  }

  async updatePassword(id: UUID, hash: string): Promise<void> {
    await this.pool.query(
      'UPDATE customers SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [hash, id]
    );
  }

  async deactivate(id: UUID): Promise<void> {
    await this.pool.query(
      'UPDATE customers SET is_active = false, updated_at = NOW() WHERE id = $1',
      [id]
    );
  }

  async getOrderCount(customerId: UUID): Promise<number> {
    const { rows } = await this.pool.query(
      'SELECT COUNT(*) FROM orders WHERE customer_id = $1',
      [customerId]
    );
    return parseInt(rows[0].count, 10);
  }

  async getTotalSpent(customerId: UUID): Promise<number> {
    const { rows } = await this.pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total
       FROM orders
       WHERE customer_id = $1 AND status NOT IN ('cancelled', 'refunded')`,
      [customerId]
    );
    return parseFloat(rows[0].total);
  }
}
