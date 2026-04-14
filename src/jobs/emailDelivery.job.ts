import type { Job } from 'bullmq';
import { container } from '../container';
import { EmailService } from '../modules/email/email.service';
import { logger } from '../config/logger';
import { createWorker, emailQueue } from './queue';

export interface EmailJobData {
  notificationId: string;
  to: string;
  subject: string;
  html: string;
}

export async function enqueueEmailDelivery(data: EmailJobData): Promise<void> {
  await emailQueue.add('send', data, {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 30000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  });
}

export function startEmailDeliveryWorker(): void {
  const worker = createWorker(
    'email-delivery',
    async (job: Job<EmailJobData>) => {
      const emailService = container.resolve(EmailService);
      await emailService.processEmailJob(job.data);
    },
    5,
  );

  logger.info('Email delivery worker started');
}
