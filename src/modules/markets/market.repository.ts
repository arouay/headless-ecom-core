import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID } from '../../shared/types/common';
import type { Market, MarketLanguage, MarketWithLanguages } from './market.model';

@injectable()
export class MarketRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(onlyActive = false): Promise<MarketWithLanguages[]> {
    const condition = onlyActive ? 'WHERE m.is_active = true' : '';
    const { rows: markets } = await this.pool.query<Market>(
      `SELECT * FROM markets m ${condition} ORDER BY is_default DESC, name ASC`,
    );

    if (markets.length === 0) return [];

    const marketIds = markets.map((m) => m.id);
    const { rows: languages } = await this.pool.query<MarketLanguage>(
      `SELECT * FROM market_languages WHERE market_id = ANY($1) ORDER BY is_default DESC, language_code ASC`,
      [marketIds],
    );

    const langsByMarket = new Map<string, MarketLanguage[]>();
    for (const lang of languages) {
      const arr = langsByMarket.get(lang.market_id) ?? [];
      arr.push(lang);
      langsByMarket.set(lang.market_id, arr);
    }

    return markets.map((m) => ({
      ...m,
      languages: langsByMarket.get(m.id) ?? [],
    }));
  }

  async findByCode(code: string): Promise<MarketWithLanguages | null> {
    const { rows } = await this.pool.query<Market>(`SELECT * FROM markets WHERE code = $1 AND is_active = true`, [
      code,
    ]);
    if (rows.length === 0) return null;

    const market = rows[0];
    const { rows: languages } = await this.pool.query<MarketLanguage>(
      `SELECT * FROM market_languages WHERE market_id = $1 ORDER BY is_default DESC, language_code ASC`,
      [market.id],
    );

    return { ...market, languages };
  }

  async findDefault(): Promise<MarketWithLanguages | null> {
    const { rows } = await this.pool.query<Market>(
      `SELECT * FROM markets WHERE is_default = true AND is_active = true LIMIT 1`,
    );
    if (rows.length === 0) return null;

    const market = rows[0];
    const { rows: languages } = await this.pool.query<MarketLanguage>(
      `SELECT * FROM market_languages WHERE market_id = $1 ORDER BY is_default DESC, language_code ASC`,
      [market.id],
    );

    return { ...market, languages };
  }

  async findById(id: UUID): Promise<MarketWithLanguages | null> {
    const { rows } = await this.pool.query<Market>(`SELECT * FROM markets WHERE id = $1`, [id]);
    if (rows.length === 0) return null;

    const market = rows[0];
    const { rows: languages } = await this.pool.query<MarketLanguage>(
      `SELECT * FROM market_languages WHERE market_id = $1 ORDER BY is_default DESC, language_code ASC`,
      [market.id],
    );

    return { ...market, languages };
  }

  async create(data: {
    code: string;
    name: string;
    country_code: string;
    currency_code: string;
    is_default?: boolean;
    is_active?: boolean;
  }): Promise<Market> {
    if (data.is_default) {
      await this.pool.query(`UPDATE markets SET is_default = false WHERE is_default = true`);
    }

    const { rows } = await this.pool.query<Market>(
      `INSERT INTO markets (code, name, country_code, currency_code, is_default, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [data.code, data.name, data.country_code, data.currency_code, data.is_default ?? false, data.is_active ?? true],
    );
    return rows[0];
  }

  async update(
    id: UUID,
    data: Partial<{
      code: string;
      name: string;
      country_code: string;
      currency_code: string;
      is_default: boolean;
      is_active: boolean;
    }>,
  ): Promise<Market | null> {
    if (data.is_default) {
      await this.pool.query(`UPDATE markets SET is_default = false WHERE is_default = true AND id != $1`, [id]);
    }

    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.code !== undefined) {
      fields.push(`code = $${paramIndex++}`);
      params.push(data.code);
    }
    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.country_code !== undefined) {
      fields.push(`country_code = $${paramIndex++}`);
      params.push(data.country_code);
    }
    if (data.currency_code !== undefined) {
      fields.push(`currency_code = $${paramIndex++}`);
      params.push(data.currency_code);
    }
    if (data.is_default !== undefined) {
      fields.push(`is_default = $${paramIndex++}`);
      params.push(data.is_default);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return this.findById(id);

    fields.push('updated_at = NOW()');
    params.push(id);

    const { rows } = await this.pool.query<Market>(
      `UPDATE markets SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params,
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM markets WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async setLanguages(marketId: UUID, languages: { language_code: string; is_default: boolean }[]): Promise<void> {
    await this.pool.query(`DELETE FROM market_languages WHERE market_id = $1`, [marketId]);

    if (languages.length === 0) return;

    const valueStrings: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const lang of languages) {
      valueStrings.push(`($${paramIndex++}, $${paramIndex++}, $${paramIndex++})`);
      values.push(marketId, lang.language_code, lang.is_default);
    }

    await this.pool.query(
      `INSERT INTO market_languages (market_id, language_code, is_default) VALUES ${valueStrings.join(', ')}`,
      values,
    );
  }
}
