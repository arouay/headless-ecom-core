import { injectable, inject } from 'tsyringe';
import type { Pool, PoolClient } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID } from '../../shared/types/common';
import type { TaxRate } from './tax-rate.model';

@injectable()
export class TaxRateRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findByMarketId(marketId: UUID): Promise<TaxRate[]> {
    const { rows } = await this.pool.query<TaxRate>(
      `SELECT * FROM market_tax_rates WHERE market_id = $1 ORDER BY is_default DESC, rate DESC`,
      [marketId],
    );
    return rows;
  }

  async findById(id: UUID): Promise<TaxRate | null> {
    const { rows } = await this.pool.query<TaxRate>(`SELECT * FROM market_tax_rates WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  async findDefaultByMarketId(marketId: UUID, client?: PoolClient): Promise<TaxRate | null> {
    const conn = client ?? this.pool;
    const { rows } = await conn.query<TaxRate>(
      `SELECT * FROM market_tax_rates WHERE market_id = $1 AND is_default = true AND is_active = true LIMIT 1`,
      [marketId],
    );
    return rows[0] || null;
  }

  async create(data: {
    market_id: UUID;
    name: string;
    rate: number;
    is_default?: boolean;
    is_active?: boolean;
  }): Promise<TaxRate> {
    if (data.is_default) {
      await this.pool.query(
        `UPDATE market_tax_rates SET is_default = false WHERE market_id = $1 AND is_default = true`,
        [data.market_id],
      );
    }

    const { rows } = await this.pool.query<TaxRate>(
      `INSERT INTO market_tax_rates (market_id, name, rate, is_default, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.market_id, data.name, data.rate, data.is_default ?? false, data.is_active ?? true],
    );
    return rows[0];
  }

  async update(
    id: UUID,
    data: Partial<{ name: string; rate: number; is_default: boolean; is_active: boolean }>,
  ): Promise<TaxRate | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    if (data.is_default) {
      await this.pool.query(
        `UPDATE market_tax_rates SET is_default = false WHERE market_id = $1 AND id != $2 AND is_default = true`,
        [existing.market_id, id],
      );
    }

    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${idx++}`);
      params.push(data.name);
    }
    if (data.rate !== undefined) {
      fields.push(`rate = $${idx++}`);
      params.push(data.rate);
    }
    if (data.is_default !== undefined) {
      fields.push(`is_default = $${idx++}`);
      params.push(data.is_default);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${idx++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = NOW()');
    params.push(id);

    const { rows } = await this.pool.query<TaxRate>(
      `UPDATE market_tax_rates SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      params,
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM market_tax_rates WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
