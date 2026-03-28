-- Up Migration: Shipping tables

CREATE TABLE shipping_zones (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(200) NOT NULL,
  countries       TEXT[] NOT NULL,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE TRIGGER trg_shipping_zones_updated_at BEFORE UPDATE ON shipping_zones
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE shipping_rates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id         UUID NOT NULL REFERENCES shipping_zones(id) ON DELETE CASCADE,
  name            VARCHAR(200) NOT NULL,
  carrier         VARCHAR(100) DEFAULT 'barid_al_maghrib',
  min_weight_grams INTEGER DEFAULT 0,
  max_weight_grams INTEGER,
  price           NUMERIC(12,2) NOT NULL,
  estimated_days_min INTEGER,
  estimated_days_max INTEGER,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sr_zone ON shipping_rates(zone_id);
CREATE TRIGGER trg_shipping_rates_updated_at BEFORE UPDATE ON shipping_rates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE shipments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  carrier         VARCHAR(100) DEFAULT 'barid_al_maghrib',
  tracking_number VARCHAR(255),
  status          VARCHAR(30) DEFAULT 'pending',
  shipping_rate_id UUID REFERENCES shipping_rates(id),
  weight_grams    INTEGER,
  shipped_at      TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  label_url       VARCHAR(500),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_shipments_order ON shipments(order_id);
CREATE INDEX idx_shipments_tracking ON shipments(tracking_number);
CREATE TRIGGER trg_shipments_updated_at BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
