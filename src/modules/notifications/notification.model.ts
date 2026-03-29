import type { UUID, Timestamps } from '../../shared/types/common';

export interface NotificationTemplate extends Timestamps {
  id: UUID;
  name: string;
  subject: string;
  body: string;
  channel: 'email' | 'sms';
}

export interface Notification extends Timestamps {
  id: UUID;
  template_id: UUID;
  customer_id: UUID;
  channel: 'email' | 'sms';
  recipient: string;
  subject: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
  variables: Record<string, string>;
}
