import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, PaginationParams } from '../../shared/types/common';
import { ProductReview, ReviewSummary } from './review.model';
import { getOffset } from '../../shared/utils/pagination';

@injectable()
export class ReviewRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findByProductId(
    productId: UUID,
    pagination: PaginationParams
  ): Promise<{ data: ProductReview[]; total: number }> {
    const offset = getOffset(pagination);

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM product_reviews WHERE product_id = $1 AND status = 'approved'`,
      [productId]
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query(
      `SELECT r.*, c.first_name AS customer_first_name
       FROM product_reviews r
       JOIN customers c ON c.id = r.customer_id
       WHERE r.product_id = $1 AND r.status = 'approved'
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [productId, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async findAll(
    filters: { status?: string; productId?: string },
    pagination: PaginationParams
  ): Promise<{ data: ProductReview[]; total: number }> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (filters.status) {
      conditions.push(`r.status = $${paramIdx++}`);
      params.push(filters.status);
    }
    if (filters.productId) {
      conditions.push(`r.product_id = $${paramIdx++}`);
      params.push(filters.productId);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM product_reviews r ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query(
      `SELECT r.*, c.first_name AS customer_first_name
       FROM product_reviews r
       JOIN customers c ON c.id = r.customer_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...params, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async findById(id: UUID): Promise<ProductReview | null> {
    const { rows } = await this.pool.query(
      `SELECT r.*, c.first_name AS customer_first_name
       FROM product_reviews r
       JOIN customers c ON c.id = r.customer_id
       WHERE r.id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async create(data: {
    product_id: UUID;
    customer_id: UUID;
    title: string;
    body: string;
    rating: number;
    is_verified_purchase: boolean;
  }): Promise<ProductReview> {
    const { rows } = await this.pool.query(
      `INSERT INTO product_reviews (product_id, customer_id, title, body, rating, is_verified_purchase, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING *`,
      [data.product_id, data.customer_id, data.title, data.body, data.rating, data.is_verified_purchase]
    );
    return rows[0];
  }

  async update(
    id: UUID,
    data: { title?: string; body?: string; rating?: number }
  ): Promise<ProductReview | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (data.title !== undefined) {
      fields.push(`title = $${paramIdx++}`);
      params.push(data.title);
    }
    if (data.body !== undefined) {
      fields.push(`body = $${paramIdx++}`);
      params.push(data.body);
    }
    if (data.rating !== undefined) {
      fields.push(`rating = $${paramIdx++}`);
      params.push(data.rating);
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query(
      `UPDATE product_reviews SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM product_reviews WHERE id = $1`,
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async updateStatus(id: UUID, status: 'approved' | 'rejected'): Promise<ProductReview | null> {
    const { rows } = await this.pool.query(
      `UPDATE product_reviews SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return rows[0] || null;
  }

  async getSummary(productId: UUID): Promise<ReviewSummary> {
    const statsResult = await this.pool.query(
      `SELECT COUNT(*)::int AS count, COALESCE(AVG(rating)::numeric(3,2), 0) AS avg_rating
       FROM product_reviews
       WHERE product_id = $1 AND status = 'approved'`,
      [productId]
    );

    const distResult = await this.pool.query(
      `SELECT rating, COUNT(*)::int AS count
       FROM product_reviews
       WHERE product_id = $1 AND status = 'approved'
       GROUP BY rating
       ORDER BY rating`,
      [productId]
    );

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>;
    for (const row of distResult.rows) {
      distribution[row.rating] = row.count;
    }

    return {
      product_id: productId,
      avg_rating: parseFloat(statsResult.rows[0].avg_rating),
      count: statsResult.rows[0].count,
      distribution: distribution as ReviewSummary['distribution'],
    };
  }

  async isVerifiedPurchase(customerId: UUID, productId: UUID): Promise<boolean> {
    const { rows } = await this.pool.query(
      `SELECT 1 FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.customer_id = $1 AND oi.product_id = $2 AND o.status = 'delivered'
       LIMIT 1`,
      [customerId, productId]
    );
    return rows.length > 0;
  }
}
