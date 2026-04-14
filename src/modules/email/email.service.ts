import { injectable, inject } from 'tsyringe';
import { ResendProvider } from './providers/resend.provider';
import { NotificationRepository } from '../notifications/notification.repository';
import type { EmailJobData } from '../../jobs/emailDelivery.job';
import { logger } from '../../config/logger';

@injectable()
export class EmailService {
  constructor(
    @inject(ResendProvider) private provider: ResendProvider,
    @inject(NotificationRepository) private notificationRepo: NotificationRepository,
  ) {}

  async processEmailJob(data: EmailJobData): Promise<void> {
    try {
      const result = await this.provider.send({
        to: data.to,
        subject: data.subject,
        html: data.html,
      });

      await this.notificationRepo.updateNotificationStatus(data.notificationId, 'sent');

      logger.info(
        { notificationId: data.notificationId, providerId: result.providerId, to: data.to },
        'Email sent successfully',
      );
    } catch (err) {
      await this.notificationRepo.updateNotificationStatus(data.notificationId, 'failed');

      logger.error(
        { err, notificationId: data.notificationId, to: data.to },
        'Email delivery failed',
      );

      throw err;
    }
  }
}
