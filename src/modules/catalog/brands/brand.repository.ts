import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../../container';
import { UUID, PaginationParams } from '../../../shared/types/common';
import { getOffset } from '../../../shared/utils/pagination';
import { generateSlug } from '../../../shared/utils/slug';
import { Brand } from './brand.model';
import { CreateBrandInput, UpdateBrandInput } from './brand.validation';

@injectable()
export class BrandRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(params: PaginationParams & { is_active?: boolean }): Promise<{ data: Brand[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (params.is_active !== undefined) {
      conditions.push(`is_active = $${paramIndex++}`);
      values.push(params.is_active);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM brands ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = getOffset(params);
    const dataResult = await this.pool.query<Brand>(
      `SELECT * FROM brands ${where} ORDER BY name ASC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...values, params.limit, offset]
    );

    return { data: dataResult.rows, total };
  }

  async findBySlug(slug: string): Promise<Brand | null> {
    const { rows } = await this.pool.query<Brand>(
      'SELECT * FROM brands WHERE slug = $1',
      [slug]
    );
    return rows[0] || null;
  }

  async findById(id: UUID): Promise<Brand | null> {
    const { rows } = await this.pool.query<Brand>(
      'SELECT * FROM brands WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async create(data: CreateBrandInput): Promise<Brand> {
    const slug = generateSlug(data.name);
    const { rows } = await this.pool.query<Brand>(
      `INSERT INTO brands (name, slug, description, logo_url, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.name,
        slug,
        data.description || null,
        data.logo_url || null,
        data.is_active ?? true,
      ]
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateBrandInput): Promise<Brand | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(data.name);
      fields.push(`slug = $${paramIndex++}`);
      values.push(generateSlug(data.name));
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(data.description);
    }
    if (data.logo_url !== undefined) {
      fields.push(`logo_url = $${paramIndex++}`);
      values.push(data.logo_url);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(data.is_active);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await this.pool.query<Brand>(
      `UPDATE brands SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM brands WHERE id = $1',
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }
}
