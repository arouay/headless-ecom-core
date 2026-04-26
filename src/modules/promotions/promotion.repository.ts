import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID, PaginationParams } from '../../shared/types/common';
import type { Promotion, PromotionRule, Coupon, CouponUsage } from './promotion.model';
import type {
  CreatePromotionInput,
  UpdatePromotionInput,
  CreateRuleInput,
  CreateCouponInput,
  UpdateCouponInput,
} from './promotion.validation';
import { getOffset } from '../../shared/utils/pagination';

@injectable()
export class PromotionRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // ========================
  // Promotions
  // ========================

  async findAll(
    filters: { is_active?: boolean; discount_type?: string; q?: string },
    pagination: PaginationParams,
  ): Promise<{ data: Promotion[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (filters.is_active !== undefined) {
      conditions.push(`is_active = $${idx++}`);
      values.push(filters.is_active);
    }
    if (filters.discount_type) {
      conditions.push(`discount_type = $${idx++}`);
      values.push(filters.discount_type);
    }
    if (filters.q) {
      conditions.push(`name ILIKE $${idx++}`);
      values.push(`%${filters.q}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = getOffset(pagination);

    const countResult = await this.pool.query(`SELECT COUNT(*) FROM promotions ${where}`, values);
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query<Promotion>(
      `SELECT * FROM promotions ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, pagination.limit, offset],
    );

    return { data: rows, total };
  }

  async findById(id: UUID): Promise<Promotion | null> {
    const { rows } = await this.pool.query<Promotion>('SELECT * FROM promotions WHERE id = $1', [id]);
    return rows[0] || null;
  }

  async findActive(): Promise<Promotion[]> {
    const { rows } = await this.pool.query<Promotion>(
      `SELECT * FROM promotions
       WHERE is_active = true
         AND starts_at <= NOW()
         AND (ends_at IS NULL OR ends_at >= NOW())
       ORDER BY created_at DESC`,
    );
    return rows;
  }

  async create(data: CreatePromotionInput): Promise<Promotion> {
    const { rows } = await this.pool.query<Promotion>(
      `INSERT INTO promotions (name, description, discount_type, target, discount_value, is_active, starts_at, ends_at, min_purchase_amount, max_discount_amount, usage_limit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        data.name,
        data.description || null,
        data.discount_type,
        data.target,
        data.discount_value,
        data.is_active,
        data.starts_at,
        data.ends_at || null,
        data.min_purchase_amount || null,
        data.max_discount_amount || null,
        data.usage_limit || null,
      ],
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdatePromotionInput): Promise<Promotion | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const updatable = [
      'name',
      'description',
      'discount_type',
      'target',
      'discount_value',
      'is_active',
      'starts_at',
      'ends_at',
      'min_purchase_amount',
      'max_discount_amount',
      'usage_limit',
    ] as const;

    for (const field of updatable) {
      if (data[field] !== undefined) {
        fields.push(`${field} = $${idx++}`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.pool.query<Promotion>(
      `UPDATE promotions SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM promotions WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  // ========================
  // Rules
  // ========================

  async findRulesByPromotionId(promotionId: UUID): Promise<PromotionRule[]> {
    const { rows } = await this.pool.query<PromotionRule>(
      'SELECT * FROM promotion_rules WHERE promotion_id = $1 ORDER BY created_at ASC',
      [promotionId],
    );
    return rows;
  }

  async createRule(promotionId: UUID, data: CreateRuleInput): Promise<PromotionRule> {
    const { rows } = await this.pool.query<PromotionRule>(
      `INSERT INTO promotion_rules (promotion_id, rule_type, field, operator, value)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [promotionId, data.rule_type, data.field, data.operator, data.value],
    );
    return rows[0];
  }

  async deleteRule(ruleId: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM promotion_rules WHERE id = $1', [ruleId]);
    return (result.rowCount ?? 0) > 0;
  }

  // ========================
  // Coupons
  // ========================

  async findAllCoupons(pagination: PaginationParams): Promise<{ data: Coupon[]; total: number }> {
    const offset = getOffset(pagination);

    const countResult = await this.pool.query('SELECT COUNT(*) FROM coupons');
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query<Coupon>(
      `SELECT * FROM coupons ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [pagination.limit, offset],
    );

    return { data: rows, total };
  }

  async findCouponByCode(code: string): Promise<Coupon | null> {
    const { rows } = await this.pool.query<Coupon>('SELECT * FROM coupons WHERE code = $1', [code.toUpperCase()]);
    return rows[0] || null;
  }

  async findCouponById(id: UUID): Promise<Coupon | null> {
    const { rows } = await this.pool.query<Coupon>('SELECT * FROM coupons WHERE id = $1', [id]);
    return rows[0] || null;
  }

  async createCoupon(data: CreateCouponInput): Promise<Coupon> {
    const { rows } = await this.pool.query<Coupon>(
      `INSERT INTO coupons (code, promotion_id, max_uses, max_uses_per_customer, is_active, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.code,
        data.promotion_id,
        data.max_uses || null,
        data.max_uses_per_customer || null,
        data.is_active,
        data.expires_at || null,
      ],
    );
    return rows[0];
  }

  async updateCoupon(id: UUID, data: UpdateCouponInput): Promise<Coupon | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const updatable = ['code', 'promotion_id', 'max_uses', 'max_uses_per_customer', 'is_active', 'expires_at'] as const;

    for (const field of updatable) {
      if (data[field] !== undefined) {
        fields.push(`${field} = $${idx++}`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return this.findCouponById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.pool.query<Coupon>(
      `UPDATE coupons SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async deleteCoupon(id: UUID): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM coupons WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  // ========================
  // Coupon Usage
  // ========================

  async findUsageByCustomerAndCoupon(customerId: UUID, couponId: UUID): Promise<CouponUsage[]> {
    const { rows } = await this.pool.query<CouponUsage>(
      'SELECT * FROM coupon_usage WHERE customer_id = $1 AND coupon_id = $2',
      [customerId, couponId],
    );
    return rows;
  }

  async countUsageByCustomer(customerId: UUID, couponId: UUID): Promise<number> {
    const { rows } = await this.pool.query(
      'SELECT COUNT(*) FROM coupon_usage WHERE customer_id = $1 AND coupon_id = $2',
      [customerId, couponId],
    );
    return parseInt(rows[0].count, 10);
  }

  async createUsage(data: { coupon_id: UUID; customer_id: UUID; order_id?: UUID }): Promise<CouponUsage> {
    const { rows } = await this.pool.query<CouponUsage>(
      `INSERT INTO coupon_usage (coupon_id, customer_id, order_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.coupon_id, data.customer_id, data.order_id || null],
    );
    return rows[0];
  }

  async incrementCouponUsage(couponId: UUID): Promise<void> {
    await this.pool.query('UPDATE coupons SET current_uses = current_uses + 1 WHERE id = $1', [couponId]);
  }
}
