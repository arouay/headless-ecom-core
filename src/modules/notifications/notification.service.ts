import { injectable, inject } from 'tsyringe';
import { NotificationRepository } from './notification.repository';
import type { UUID, PaginationParams } from '../../shared/types/common';
import type { NotificationTemplate, Notification } from './notification.model';
import type { CreateTemplateInput, UpdateTemplateInput } from './notification.validation';
import { NotFoundError } from '../../shared/errors/AppError';

@injectable()
export class NotificationService {
  constructor(@inject(NotificationRepository) private repo: NotificationRepository) {}

  // --- Template CRUD ---

  async listTemplates(): Promise<NotificationTemplate[]> {
    return this.repo.findAllTemplates();
  }

  async getTemplate(id: UUID): Promise<NotificationTemplate> {
    const template = await this.repo.findTemplateById(id);
    if (!template) {
      throw new NotFoundError('Notification template', id);
    }
    return template;
  }

  async createTemplate(data: CreateTemplateInput): Promise<NotificationTemplate> {
    return this.repo.createTemplate(data);
  }

  async updateTemplate(id: UUID, data: UpdateTemplateInput): Promise<NotificationTemplate> {
    const template = await this.repo.findTemplateById(id);
    if (!template) {
      throw new NotFoundError('Notification template', id);
    }
    const updated = await this.repo.updateTemplate(id, data);
    return updated!;
  }

  // --- Notifications ---

  async sendNotification(params: {
    templateName: string;
    customerId: UUID;
    channel: 'email' | 'sms';
    recipient: string;
    variables: Record<string, string>;
  }): Promise<Notification> {
    const template = await this.repo.findTemplateByName(params.templateName);
    if (!template) {
      throw new NotFoundError('Notification template', params.templateName);
    }

    const subject = this.replacePlaceholders(template.subject, params.variables);
    const body = this.replacePlaceholders(template.body, params.variables);

    return this.repo.createNotification({
      template_id: template.id,
      customer_id: params.customerId,
      channel: params.channel,
      recipient: params.recipient,
      subject,
      body,
      status: 'pending',
      variables: params.variables,
    });
  }

  async listNotifications(
    filters: { customerId?: string; status?: string; channel?: string },
    pagination: PaginationParams,
  ): Promise<{ data: Notification[]; total: number }> {
    return this.repo.findAllNotifications(filters, pagination);
  }

  async markSent(id: UUID): Promise<void> {
    const notification = await this.repo.findNotificationById(id);
    if (!notification) {
      throw new NotFoundError('Notification', id);
    }
    await this.repo.updateNotificationStatus(id, 'sent');
  }

  async markFailed(id: UUID): Promise<void> {
    const notification = await this.repo.findNotificationById(id);
    if (!notification) {
      throw new NotFoundError('Notification', id);
    }
    await this.repo.updateNotificationStatus(id, 'failed');
  }

  private replacePlaceholders(text: string, variables: Record<string, string>): string {
    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key] !== undefined ? variables[key] : match;
    });
  }
}
