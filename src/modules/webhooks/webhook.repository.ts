import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, PaginationParams } from '../../shared/types/common';
import { WebhookEndpoint, WebhookEvent } from './webhook.model';
import { getOffset } from '../../shared/utils/pagination';
import { CreateEndpointInput, UpdateEndpointInput } from './webhook.validation';
import { generateToken } from '../../shared/utils/crypto';

@injectable()
export class WebhookRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // --- Endpoints ---

  async findAll(): Promise<WebhookEndpoint[]> {
    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_endpoints ORDER BY created_at DESC`
    );
    return rows;
  }

  async findById(id: UUID): Promise<WebhookEndpoint | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_endpoints WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async create(data: CreateEndpointInput): Promise<WebhookEndpoint> {
    const secret = generateToken(32);
    const { rows } = await this.pool.query(
      `INSERT INTO webhook_endpoints (url, secret, events, is_active, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.url, secret, JSON.stringify(data.events), data.is_active, data.description || null]
    );
    return rows[0];
  }

  async update(id: UUID, data: UpdateEndpointInput): Promise<WebhookEndpoint | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (data.url !== undefined) {
      fields.push(`url = $${paramIdx++}`);
      params.push(data.url);
    }
    if (data.events !== undefined) {
      fields.push(`events = $${paramIdx++}`);
      params.push(JSON.stringify(data.events));
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIdx++}`);
      params.push(data.description);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIdx++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query(
      `UPDATE webhook_endpoints SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM webhook_endpoints WHERE id = $1`,
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async findActiveByEvent(eventType: string): Promise<WebhookEndpoint[]> {
    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_endpoints WHERE is_active = true AND events @> $1`,
      [JSON.stringify([eventType])]
    );
    return rows;
  }

  // --- Events ---

  async findEventsByEndpointId(
    endpointId: UUID,
    pagination: PaginationParams
  ): Promise<{ data: WebhookEvent[]; total: number }> {
    const offset = getOffset(pagination);

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM webhook_events WHERE endpoint_id = $1`,
      [endpointId]
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_events WHERE endpoint_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [endpointId, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async findEventById(id: UUID): Promise<WebhookEvent | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_events WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createEvent(data: {
    endpoint_id: UUID;
    event_type: string;
    payload: Record<string, unknown>;
  }): Promise<WebhookEvent> {
    const { rows } = await this.pool.query(
      `INSERT INTO webhook_events (endpoint_id, event_type, payload, status, attempts)
       VALUES ($1, $2, $3, 'pending', 0)
       RETURNING *`,
      [data.endpoint_id, data.event_type, JSON.stringify(data.payload)]
    );
    return rows[0];
  }

  async updateEventStatus(
    id: UUID,
    status: 'pending' | 'delivered' | 'failed',
    responseStatus?: number | null,
    responseBody?: string | null,
    nextRetryAt?: Date | null
  ): Promise<WebhookEvent | null> {
    const { rows } = await this.pool.query(
      `UPDATE webhook_events
       SET status = $1, response_status = $2, response_body = $3, next_retry_at = $4,
           attempts = attempts + 1, updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [status, responseStatus ?? null, responseBody ?? null, nextRetryAt ?? null, id]
    );
    return rows[0] || null;
  }

  async findPendingRetries(): Promise<WebhookEvent[]> {
    const { rows } = await this.pool.query(
      `SELECT * FROM webhook_events
       WHERE status IN ('pending', 'failed')
       AND (next_retry_at IS NULL OR next_retry_at <= NOW())
       ORDER BY created_at ASC`
    );
    return rows;
  }
}
