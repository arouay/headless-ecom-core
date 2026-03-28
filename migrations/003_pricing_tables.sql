-- Up Migration: Pricing tables

CREATE TABLE pricebooks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(200) NOT NULL,
  description     TEXT,
  currency        VARCHAR(3) DEFAULT 'MAD',
  is_default      BOOLEAN DEFAULT false,
  is_active       BOOLEAN DEFAULT true,
  priority        INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_pricebooks_updated_at BEFORE UPDATE ON pricebooks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE pricebook_entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pricebook_id    UUID NOT NULL REFERENCES pricebooks(id) ON DELETE CASCADE,
  variant_id      UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  price           NUMERIC(12,2) NOT NULL,
  min_quantity    INTEGER DEFAULT 1,
  start_date      TIMESTAMPTZ,
  end_date        TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(pricebook_id, variant_id, min_quantity)
);
CREATE INDEX idx_pbe_variant ON pricebook_entries(variant_id);
CREATE INDEX idx_pbe_pricebook ON pricebook_entries(pricebook_id);
CREATE INDEX idx_pbe_dates ON pricebook_entries(start_date, end_date);
CREATE TRIGGER trg_pbe_updated_at BEFORE UPDATE ON pricebook_entries
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
