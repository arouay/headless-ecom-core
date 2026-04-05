import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID, PaginationParams, AdminRole } from '../../shared/types/common';
import { getOffset } from '../../shared/utils/pagination';
import type { AdminUser, DashboardStats, DashboardRecentOrder } from './admin.model';
import type { CreateAdminInput, UpdateAdminInput } from './admin.validation';
import { hashPassword } from '../../shared/utils/crypto';

@injectable()
export class AdminRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(
    params: PaginationParams & { role?: AdminRole; is_active?: boolean }
  ): Promise<{ data: AdminUser[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (params.role) {
      conditions.push(`role = $${paramIndex++}`);
      values.push(params.role);
    }

    if (params.is_active !== undefined) {
      conditions.push(`is_active = $${paramIndex++}`);
      values.push(params.is_active);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM admin_users ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = getOffset(params);
    const dataResult = await this.pool.query<AdminUser>(
      `SELECT * FROM admin_users ${where} ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, params.limit, offset]
    );

    return { data: dataResult.rows, total };
  }

  async findById(id: UUID): Promise<AdminUser | null> {
    const { rows } = await this.pool.query<AdminUser>(
      'SELECT * FROM admin_users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async findByEmail(email: string): Promise<AdminUser | null> {
    const { rows } = await this.pool.query<AdminUser>(
      'SELECT * FROM admin_users WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  }

  async create(data: CreateAdminInput): Promise<AdminUser> {
    const password_hash = await hashPassword(data.password);
    const { rows } = await this.pool.query<AdminUser>(
      `INSERT INTO admin_users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.email, password_hash, data.first_name, data.last_name, data.role]
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateAdminInput): Promise<AdminUser | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(data.email);
    }
    if (data.first_name !== undefined) {
      fields.push(`first_name = $${paramIndex++}`);
      values.push(data.first_name);
    }
    if (data.last_name !== undefined) {
      fields.push(`last_name = $${paramIndex++}`);
      values.push(data.last_name);
    }
    if (data.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(data.role);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(data.is_active);
    }
    if (data.password !== undefined) {
      const password_hash = await hashPassword(data.password);
      fields.push(`password_hash = $${paramIndex++}`);
      values.push(password_hash);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await this.pool.query<AdminUser>(
      `UPDATE admin_users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM admin_users WHERE id = $1',
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const [ordersResult, revenueResult, customersResult, productsResult, recentOrdersResult, revenueByDayResult] =
      await Promise.all([
        this.pool.query('SELECT COUNT(*) FROM orders'),
        this.pool.query("SELECT COALESCE(SUM(grand_total), 0) AS revenue FROM orders WHERE status != 'cancelled'"),
        this.pool.query('SELECT COUNT(*) FROM customers'),
        this.pool.query('SELECT COUNT(*) FROM products'),
        this.pool.query<DashboardRecentOrder>(
          `SELECT o.id, o.order_number, c.email AS customer_email,
                  o.grand_total, o.status, o.placed_at
           FROM orders o
           LEFT JOIN customers c ON o.customer_id = c.id
           WHERE o.placed_at IS NOT NULL
           ORDER BY o.placed_at DESC
           LIMIT 10`
        ),
        this.pool.query<{ date: string; revenue: string; orders: string }>(
          `SELECT DATE(placed_at) AS date,
                  COALESCE(SUM(grand_total), 0) AS revenue,
                  COUNT(*) AS orders
           FROM orders
           WHERE status != 'cancelled'
             AND placed_at >= NOW() - INTERVAL '30 days'
           GROUP BY DATE(placed_at)
           ORDER BY date ASC`
        ),
      ]);

    return {
      total_orders: parseInt(ordersResult.rows[0].count, 10),
      total_revenue: parseFloat(revenueResult.rows[0].revenue),
      total_customers: parseInt(customersResult.rows[0].count, 10),
      total_products: parseInt(productsResult.rows[0].count, 10),
      recent_orders: recentOrdersResult.rows,
      revenue_by_day: revenueByDayResult.rows.map((r) => ({
        date: r.date,
        revenue: parseFloat(r.revenue),
        orders: parseInt(r.orders, 10),
      })),
    };
  }
}
