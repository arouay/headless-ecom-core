import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID } from '../../shared/types/common';
import type { Announcement } from './announcement.model';
import type { CreateAnnouncementInput, UpdateAnnouncementInput } from './announcement.validation';

@injectable()
export class AnnouncementRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findAll(): Promise<Announcement[]> {
    const { rows } = await this.pool.query<Announcement>(
      `SELECT * FROM announcements ORDER BY display_order ASC, created_at ASC`,
    );
    return rows;
  }

  async findById(id: UUID): Promise<Announcement | null> {
    const { rows } = await this.pool.query<Announcement>(`SELECT * FROM announcements WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  // Returns active announcements for a given market + language.
  // An announcement matches when its market_id is NULL (all markets) OR equals the requested market,
  // AND the same rule for language_code.
  async findActiveFor(marketId: UUID | null, languageCode: string | null): Promise<Announcement[]> {
    const { rows } = await this.pool.query<Announcement>(
      `SELECT * FROM announcements
       WHERE is_active = true
         AND (market_id IS NULL OR market_id = $1)
         AND (language_code IS NULL OR language_code = $2)
       ORDER BY display_order ASC, created_at ASC`,
      [marketId, languageCode],
    );
    return rows;
  }

  async create(data: CreateAnnouncementInput): Promise<Announcement> {
    const { rows } = await this.pool.query<Announcement>(
      `INSERT INTO announcements (message, is_active, market_id, language_code, display_order, cycle_interval_ms)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.message,
        data.is_active ?? true,
        data.market_id ?? null,
        data.language_code ?? null,
        data.display_order ?? 0,
        data.cycle_interval_ms ?? 5000,
      ],
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateAnnouncementInput): Promise<Announcement | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const updatable = [
      'message',
      'is_active',
      'market_id',
      'language_code',
      'display_order',
      'cycle_interval_ms',
    ] as const;

    for (const field of updatable) {
      if (data[field] !== undefined) {
        fields.push(`${field} = $${idx++}`);
        values.push(data[field]);
      }
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);

    const { rows } = await this.pool.query<Announcement>(
      `UPDATE announcements SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM announcements WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
