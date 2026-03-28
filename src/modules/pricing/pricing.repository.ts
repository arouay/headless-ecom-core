import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { Pricebook, PricebookEntry } from './pricing.model';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { getOffset, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class PricingRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // --- Pricebooks ---

  async findAllPricebooks(): Promise<Pricebook[]> {
    const { rows } = await this.pool.query<Pricebook>(
      `SELECT * FROM pricebooks ORDER BY priority DESC, name ASC`
    );
    return rows;
  }

  async findPricebookById(id: UUID): Promise<Pricebook | null> {
    const { rows } = await this.pool.query<Pricebook>(
      `SELECT * FROM pricebooks WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createPricebook(data: {
    name: string;
    description?: string;
    priority?: number;
    is_active?: boolean;
    is_default?: boolean;
  }): Promise<Pricebook> {
    // If this is set as default, unset other defaults
    if (data.is_default) {
      await this.pool.query(
        `UPDATE pricebooks SET is_default = false WHERE is_default = true`
      );
    }

    const { rows } = await this.pool.query<Pricebook>(
      `INSERT INTO pricebooks (name, description, priority, is_active, is_default)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.name,
        data.description || null,
        data.priority ?? 0,
        data.is_active ?? true,
        data.is_default ?? false,
      ]
    );
    return rows[0];
  }

  async updatePricebook(
    id: UUID,
    data: Partial<{
      name: string;
      description: string | null;
      priority: number;
      is_active: boolean;
      is_default: boolean;
    }>
  ): Promise<Pricebook | null> {
    // If setting as default, unset other defaults
    if (data.is_default) {
      await this.pool.query(
        `UPDATE pricebooks SET is_default = false WHERE is_default = true AND id != $1`,
        [id]
      );
    }

    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      params.push(data.description);
    }
    if (data.priority !== undefined) {
      fields.push(`priority = $${paramIndex++}`);
      params.push(data.priority);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      params.push(data.is_active);
    }
    if (data.is_default !== undefined) {
      fields.push(`is_default = $${paramIndex++}`);
      params.push(data.is_default);
    }

    if (fields.length === 0) return this.findPricebookById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<Pricebook>(
      `UPDATE pricebooks SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async deletePricebook(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM pricebooks WHERE id = $1`,
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async findDefaultPricebook(): Promise<Pricebook | null> {
    const { rows } = await this.pool.query<Pricebook>(
      `SELECT * FROM pricebooks WHERE is_default = true AND is_active = true LIMIT 1`
    );
    return rows[0] || null;
  }

  // --- Entries ---

  async findEntriesByPricebookId(
    pricebookId: UUID,
    pagination: PaginationParams
  ): Promise<PaginatedResult<PricebookEntry>> {
    const offset = getOffset(pagination);

    const { rows: countRows } = await this.pool.query(
      `SELECT COUNT(*) AS total FROM pricebook_entries WHERE pricebook_id = $1`,
      [pricebookId]
    );
    const total = parseInt(countRows[0].total, 10);

    const { rows } = await this.pool.query<PricebookEntry>(
      `SELECT * FROM pricebook_entries
       WHERE pricebook_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [pricebookId, pagination.limit, offset]
    );

    return buildPaginatedResult(rows, total, pagination);
  }

  async findEntryById(id: UUID): Promise<PricebookEntry | null> {
    const { rows } = await this.pool.query<PricebookEntry>(
      `SELECT * FROM pricebook_entries WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createEntry(
    pricebookId: UUID,
    data: {
      variant_id: UUID;
      price: number;
      compare_at_price?: number | null;
      min_quantity?: number;
      start_date?: string | null;
      end_date?: string | null;
    }
  ): Promise<PricebookEntry> {
    const { rows } = await this.pool.query<PricebookEntry>(
      `INSERT INTO pricebook_entries (pricebook_id, variant_id, price, compare_at_price, min_quantity, start_date, end_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        pricebookId,
        data.variant_id,
        data.price,
        data.compare_at_price ?? null,
        data.min_quantity ?? 1,
        data.start_date ?? null,
        data.end_date ?? null,
      ]
    );
    return rows[0];
  }

  async updateEntry(
    id: UUID,
    data: Partial<{
      price: number;
      compare_at_price: number | null;
      min_quantity: number;
      start_date: string | null;
      end_date: string | null;
    }>
  ): Promise<PricebookEntry | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      params.push(data.price);
    }
    if (data.compare_at_price !== undefined) {
      fields.push(`compare_at_price = $${paramIndex++}`);
      params.push(data.compare_at_price);
    }
    if (data.min_quantity !== undefined) {
      fields.push(`min_quantity = $${paramIndex++}`);
      params.push(data.min_quantity);
    }
    if (data.start_date !== undefined) {
      fields.push(`start_date = $${paramIndex++}`);
      params.push(data.start_date);
    }
    if (data.end_date !== undefined) {
      fields.push(`end_date = $${paramIndex++}`);
      params.push(data.end_date);
    }

    if (fields.length === 0) return this.findEntryById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<PricebookEntry>(
      `UPDATE pricebook_entries SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async deleteEntry(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM pricebook_entries WHERE id = $1`,
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async resolvePrice(
    variantId: UUID,
    quantity: number = 1
  ): Promise<PricebookEntry | null> {
    const { rows } = await this.pool.query<PricebookEntry>(
      `SELECT pe.*
       FROM pricebook_entries pe
       JOIN pricebooks pb ON pb.id = pe.pricebook_id
       WHERE pe.variant_id = $1
         AND pb.is_active = true
         AND pe.min_quantity <= $2
         AND (pe.start_date IS NULL OR pe.start_date <= NOW())
         AND (pe.end_date IS NULL OR pe.end_date >= NOW())
       ORDER BY pb.priority DESC, pe.price ASC
       LIMIT 1`,
      [variantId, quantity]
    );
    return rows[0] || null;
  }
}
