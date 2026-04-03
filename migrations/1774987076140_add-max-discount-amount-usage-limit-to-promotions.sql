-- Up Migration
ALTER TABLE promotions
  ADD COLUMN max_discount_amount NUMERIC(12,2),
  ADD COLUMN usage_limit INTEGER;

-- Down Migration
ALTER TABLE promotions
  DROP COLUMN IF EXISTS max_discount_amount,
  DROP COLUMN IF EXISTS usage_limit;