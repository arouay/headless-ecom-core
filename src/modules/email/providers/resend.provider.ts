import { injectable } from 'tsyringe';
import { Resend } from 'resend';
import { config } from '../../../config';
import type { IEmailProvider, SendEmailParams, SendEmailResult } from './emailProvider.interface';
import { logger } from '../../../config/logger';

@injectable()
export class ResendProvider implements IEmailProvider {
  readonly name = 'resend';
  private client: Resend;

  constructor() {
    this.client = new Resend(config.email.resendApiKey);
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    const { data, error } = await this.client.emails.send({
      from: `${config.email.fromName} <${config.email.fromAddress}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    if (error) {
      logger.error({ error, to: params.to, subject: params.subject }, 'Resend email failed');
      throw new Error(`Resend error: ${error.message}`);
    }

    return {
      providerId: data!.id,
      success: true,
    };
  }
}
