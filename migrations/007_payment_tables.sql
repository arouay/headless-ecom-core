-- Up Migration: Payment tables

CREATE TABLE payment_methods (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  type            VARCHAR(30) NOT NULL,
  provider_id     VARCHAR(255),
  is_default      BOOLEAN DEFAULT false,
  card_last4      VARCHAR(4),
  card_brand      VARCHAR(30),
  paypal_email    VARCHAR(255),
  expires_at      VARCHAR(7),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_pm_customer ON payment_methods(customer_id);
CREATE TRIGGER trg_pm_updated_at BEFORE UPDATE ON payment_methods
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider        VARCHAR(30) NOT NULL,
  provider_payment_id VARCHAR(255),
  status          VARCHAR(30) NOT NULL DEFAULT 'pending',
  amount          NUMERIC(12,2) NOT NULL,
  currency        VARCHAR(3) DEFAULT 'MAD',
  refunded_amount NUMERIC(12,2) DEFAULT 0,
  provider_response JSONB,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_payments_provider ON payments(provider_payment_id);
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
