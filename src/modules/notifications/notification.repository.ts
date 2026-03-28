import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, PaginationParams } from '../../shared/types/common';
import { NotificationTemplate, Notification } from './notification.model';
import { getOffset } from '../../shared/utils/pagination';
import { CreateTemplateInput, UpdateTemplateInput } from './notification.validation';

@injectable()
export class NotificationRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // --- Templates ---

  async findAllTemplates(): Promise<NotificationTemplate[]> {
    const { rows } = await this.pool.query(
      `SELECT * FROM notification_templates ORDER BY created_at DESC`
    );
    return rows;
  }

  async findTemplateById(id: UUID): Promise<NotificationTemplate | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM notification_templates WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async findTemplateByName(name: string): Promise<NotificationTemplate | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM notification_templates WHERE name = $1`,
      [name]
    );
    return rows[0] || null;
  }

  async createTemplate(data: CreateTemplateInput): Promise<NotificationTemplate> {
    const { rows } = await this.pool.query(
      `INSERT INTO notification_templates (name, subject, body, channel)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.name, data.subject, data.body, data.channel]
    );
    return rows[0];
  }

  async updateTemplate(id: UUID, data: UpdateTemplateInput): Promise<NotificationTemplate | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIdx++}`);
      params.push(data.name);
    }
    if (data.subject !== undefined) {
      fields.push(`subject = $${paramIdx++}`);
      params.push(data.subject);
    }
    if (data.body !== undefined) {
      fields.push(`body = $${paramIdx++}`);
      params.push(data.body);
    }
    if (data.channel !== undefined) {
      fields.push(`channel = $${paramIdx++}`);
      params.push(data.channel);
    }

    if (fields.length === 0) return this.findTemplateById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query(
      `UPDATE notification_templates SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  // --- Notifications ---

  async findAllNotifications(
    filters: { customerId?: string; status?: string; channel?: string },
    pagination: PaginationParams
  ): Promise<{ data: Notification[]; total: number }> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIdx = 1;

    if (filters.customerId) {
      conditions.push(`customer_id = $${paramIdx++}`);
      params.push(filters.customerId);
    }
    if (filters.status) {
      conditions.push(`status = $${paramIdx++}`);
      params.push(filters.status);
    }
    if (filters.channel) {
      conditions.push(`channel = $${paramIdx++}`);
      params.push(filters.channel);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM notifications ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const { rows } = await this.pool.query(
      `SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...params, pagination.limit, offset]
    );

    return { data: rows, total };
  }

  async findNotificationById(id: UUID): Promise<Notification | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM notifications WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createNotification(data: {
    template_id: UUID;
    customer_id: UUID;
    channel: 'email' | 'sms';
    recipient: string;
    subject: string;
    body: string;
    status: 'pending' | 'sent' | 'failed';
    variables: Record<string, string>;
  }): Promise<Notification> {
    const { rows } = await this.pool.query(
      `INSERT INTO notifications (template_id, customer_id, channel, recipient, subject, body, status, variables)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.template_id,
        data.customer_id,
        data.channel,
        data.recipient,
        data.subject,
        data.body,
        data.status,
        JSON.stringify(data.variables),
      ]
    );
    return rows[0];
  }

  async updateNotificationStatus(
    id: UUID,
    status: 'pending' | 'sent' | 'failed'
  ): Promise<Notification | null> {
    const { rows } = await this.pool.query(
      `UPDATE notifications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return rows[0] || null;
  }
}
