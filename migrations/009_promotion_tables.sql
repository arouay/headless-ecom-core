-- Up Migration: Promotion tables

CREATE TABLE promotions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(200) NOT NULL,
  description     TEXT,
  type            VARCHAR(30) NOT NULL,
  value           NUMERIC(12,2),
  target          VARCHAR(30) DEFAULT 'order',
  min_purchase_amount NUMERIC(12,2),
  min_quantity    INTEGER,
  max_uses        INTEGER,
  current_uses    INTEGER DEFAULT 0,
  max_uses_per_customer INTEGER,
  applies_to_product_ids UUID[],
  applies_to_category_ids UUID[],
  starts_at       TIMESTAMPTZ NOT NULL,
  ends_at         TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT true,
  is_combinable   BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_promotions_active ON promotions(starts_at, ends_at) WHERE is_active = true;
CREATE TRIGGER trg_promotions_updated_at BEFORE UPDATE ON promotions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE promotion_rules (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id    UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  rule_type       VARCHAR(50) NOT NULL,
  configuration   JSONB NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_prules_promotion ON promotion_rules(promotion_id);

CREATE TABLE coupons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            VARCHAR(100) NOT NULL UNIQUE,
  promotion_id    UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  max_uses        INTEGER,
  current_uses    INTEGER DEFAULT 0,
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_coupons_code ON coupons(code);
CREATE TRIGGER trg_coupons_updated_at BEFORE UPDATE ON coupons
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE coupon_usage (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id       UUID NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
  used_at         TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_cu_coupon_customer ON coupon_usage(coupon_id, customer_id);
