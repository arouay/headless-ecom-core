-- Up migration

CREATE TABLE IF NOT EXISTS market_tax_rates (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id     UUID NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  rate          NUMERIC(5,2) NOT NULL CHECK (rate >= 0 AND rate <= 100),
  is_default    BOOLEAN NOT NULL DEFAULT false,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_market_tax_rates_market ON market_tax_rates (market_id);
CREATE UNIQUE INDEX idx_market_tax_rates_single_default
  ON market_tax_rates (market_id) WHERE is_default = true;

CREATE TRIGGER set_market_tax_rates_updated_at
  BEFORE UPDATE ON market_tax_rates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Seed default VAT rates for markets that already exist.

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (20%)', 20.00, true FROM markets WHERE country_code = 'FR'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Intermediate (10%)', 10.00, false FROM markets WHERE country_code = 'FR'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (5.5%)', 5.50, false FROM markets WHERE country_code = 'FR'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Super-reduced (2.1%)', 2.10, false FROM markets WHERE country_code = 'FR'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (19%)', 19.00, true FROM markets WHERE country_code = 'DE'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (7%)', 7.00, false FROM markets WHERE country_code = 'DE'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (21%)', 21.00, true FROM markets WHERE country_code = 'ES'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (10%)', 10.00, false FROM markets WHERE country_code = 'ES'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Super-reduced (4%)', 4.00, false FROM markets WHERE country_code = 'ES'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (22%)', 22.00, true FROM markets WHERE country_code = 'IT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (10%)', 10.00, false FROM markets WHERE country_code = 'IT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (5%)', 5.00, false FROM markets WHERE country_code = 'IT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Super-reduced (4%)', 4.00, false FROM markets WHERE country_code = 'IT'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (21%)', 21.00, true FROM markets WHERE country_code = 'NL'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (9%)', 9.00, false FROM markets WHERE country_code = 'NL'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (21%)', 21.00, true FROM markets WHERE country_code = 'BE'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Intermediate (12%)', 12.00, false FROM markets WHERE country_code = 'BE'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (6%)', 6.00, false FROM markets WHERE country_code = 'BE'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (20%)', 20.00, true FROM markets WHERE country_code = 'AT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Intermediate (13%)', 13.00, false FROM markets WHERE country_code = 'AT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (10%)', 10.00, false FROM markets WHERE country_code = 'AT'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (23%)', 23.00, true FROM markets WHERE country_code = 'PT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Intermediate (13%)', 13.00, false FROM markets WHERE country_code = 'PT'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (6%)', 6.00, false FROM markets WHERE country_code = 'PT'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (8.1%)', 8.10, true FROM markets WHERE country_code = 'CH'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Hospitality (3.8%)', 3.80, false FROM markets WHERE country_code = 'CH'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (2.6%)', 2.60, false FROM markets WHERE country_code = 'CH'
  ON CONFLICT DO NOTHING;

INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Standard (20%)', 20.00, true FROM markets WHERE country_code = 'GB'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Reduced (5%)', 5.00, false FROM markets WHERE country_code = 'GB'
  ON CONFLICT DO NOTHING;
INSERT INTO market_tax_rates (market_id, name, rate, is_default)
  SELECT id, 'Zero-rated (0%)', 0.00, false FROM markets WHERE country_code = 'GB'
  ON CONFLICT DO NOTHING;

-- Down migration
DROP TABLE IF EXISTS market_tax_rates;
