-- Up Migration: Address tables

CREATE TABLE addresses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  type            VARCHAR(20) DEFAULT 'shipping',
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100) NOT NULL,
  company         VARCHAR(200),
  address_line1   VARCHAR(500) NOT NULL,
  address_line2   VARCHAR(500),
  city            VARCHAR(200) NOT NULL,
  province        VARCHAR(200),
  postal_code     VARCHAR(20),
  country_code    VARCHAR(2) DEFAULT 'MA',
  phone           VARCHAR(20),
  is_default      BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_addresses_customer ON addresses(customer_id);
CREATE TRIGGER trg_addresses_updated_at BEFORE UPDATE ON addresses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
