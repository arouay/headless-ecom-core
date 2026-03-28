export interface NotificationTemplate {
  id: string;
  name: string;
  channel: string;
  subject?: string;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  template_id?: string;
  channel: string;
  recipient: string;
  subject?: string;
  body: string;
  status: string;
  sent_at?: string;
  created_at: string;
}

export interface CreateTemplateInput {
  name: string;
  channel: string;
  subject?: string;
  body: string;
  is_active?: boolean;
}

export interface UpdateTemplateInput extends Partial<CreateTemplateInput> {}
