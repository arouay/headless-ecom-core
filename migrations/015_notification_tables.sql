-- Up Migration: Notification tables

CREATE TABLE notification_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(100) NOT NULL UNIQUE,
  subject         VARCHAR(500) NOT NULL,
  body_html       TEXT NOT NULL,
  body_text       TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_notif_templates_updated_at BEFORE UPDATE ON notification_templates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id     UUID REFERENCES notification_templates(id) ON DELETE SET NULL,
  customer_id     UUID REFERENCES customers(id) ON DELETE SET NULL,
  channel         VARCHAR(20) NOT NULL,
  recipient       VARCHAR(255) NOT NULL,
  subject         VARCHAR(500),
  body            TEXT NOT NULL,
  status          VARCHAR(20) DEFAULT 'pending',
  sent_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_notif_customer ON notifications(customer_id);
CREATE INDEX idx_notif_status ON notifications(status) WHERE status = 'pending';
