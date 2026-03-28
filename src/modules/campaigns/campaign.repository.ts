import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, PaginationParams } from '../../shared/types/common';
import { Campaign, CampaignWithProducts, CampaignProduct, CampaignProductDetail } from './campaign.model';
import { CreateCampaignInput, UpdateCampaignInput } from './campaign.validation';
import { getOffset } from '../../shared/utils/pagination';

@injectable()
export class CampaignRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(
    filters: { is_active?: boolean; q?: string },
    pagination: PaginationParams
  ): Promise<{ data: Campaign[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (filters.is_active !== undefined) {
      conditions.push(`is_active = $${idx++}`);
      values.push(filters.is_active);
    }
    if (filters.q) {
      conditions.push(`name ILIKE $${idx++}`);
      values.push(`%${filters.q}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = getOffset(pagination);

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM campaigns ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query<Campaign>(
      `SELECT * FROM campaigns ${where}
       ORDER BY sort_order ASC, created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async findActive(): Promise<Campaign[]> {
    const { rows } = await this.pool.query<Campaign>(
      `SELECT * FROM campaigns
       WHERE is_active = true
         AND starts_at <= NOW()
         AND (ends_at IS NULL OR ends_at >= NOW())
       ORDER BY sort_order ASC, created_at DESC`
    );
    return rows;
  }

  async findBySlug(slug: string): Promise<CampaignWithProducts | null> {
    const { rows: campaignRows } = await this.pool.query<Campaign>(
      'SELECT * FROM campaigns WHERE slug = $1',
      [slug]
    );

    if (!campaignRows[0]) return null;

    const campaign = campaignRows[0];

    const { rows: productRows } = await this.pool.query<CampaignProductDetail>(
      `SELECT
         p.id AS product_id,
         p.name,
         p.slug,
         (SELECT url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = true LIMIT 1) AS primary_image_url,
         (SELECT price FROM product_variants pv WHERE pv.product_id = p.id ORDER BY price ASC LIMIT 1) AS base_price,
         cp.sort_order
       FROM campaign_products cp
       JOIN products p ON p.id = cp.product_id
       WHERE cp.campaign_id = $1
       ORDER BY cp.sort_order ASC`,
      [campaign.id]
    );

    return { ...campaign, products: productRows };
  }

  async findById(id: UUID): Promise<Campaign | null> {
    const { rows } = await this.pool.query<Campaign>(
      'SELECT * FROM campaigns WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async create(data: CreateCampaignInput & { slug: string }): Promise<Campaign> {
    const { rows } = await this.pool.query<Campaign>(
      `INSERT INTO campaigns (name, slug, description, banner_image_url, is_active, starts_at, ends_at, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.name,
        data.slug,
        data.description || null,
        data.banner_image_url || null,
        data.is_active,
        data.starts_at,
        data.ends_at || null,
        data.sort_order,
      ]
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateCampaignInput & { slug?: string }): Promise<Campaign | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const updatable = [
      'name', 'slug', 'description', 'banner_image_url',
      'is_active', 'starts_at', 'ends_at', 'sort_order',
    ] as const;

    for (const field of updatable) {
      if ((data as Record<string, unknown>)[field] !== undefined) {
        fields.push(`${field} = $${idx++}`);
        values.push((data as Record<string, unknown>)[field]);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.pool.query<Campaign>(
      `UPDATE campaigns SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM campaigns WHERE id = $1',
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async addProduct(campaignId: UUID, productId: UUID, sortOrder: number = 0): Promise<CampaignProduct> {
    const { rows } = await this.pool.query<CampaignProduct>(
      `INSERT INTO campaign_products (campaign_id, product_id, sort_order)
       VALUES ($1, $2, $3)
       ON CONFLICT (campaign_id, product_id) DO UPDATE SET sort_order = $3
       RETURNING *`,
      [campaignId, productId, sortOrder]
    );
    return rows[0];
  }

  async removeProduct(campaignId: UUID, productId: UUID): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM campaign_products WHERE campaign_id = $1 AND product_id = $2',
      [campaignId, productId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getProducts(campaignId: UUID): Promise<CampaignProductDetail[]> {
    const { rows } = await this.pool.query<CampaignProductDetail>(
      `SELECT
         p.id AS product_id,
         p.name,
         p.slug,
         (SELECT url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = true LIMIT 1) AS primary_image_url,
         (SELECT price FROM product_variants pv WHERE pv.product_id = p.id ORDER BY price ASC LIMIT 1) AS base_price,
         cp.sort_order
       FROM campaign_products cp
       JOIN products p ON p.id = cp.product_id
       WHERE cp.campaign_id = $1
       ORDER BY cp.sort_order ASC`,
      [campaignId]
    );
    return rows;
  }
}
