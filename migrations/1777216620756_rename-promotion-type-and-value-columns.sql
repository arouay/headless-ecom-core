-- Up Migration: rename promotion columns to match API contract (discount_type, discount_value)
ALTER TABLE promotions RENAME COLUMN type TO discount_type;
ALTER TABLE promotions RENAME COLUMN value TO discount_value;

-- Down Migration
ALTER TABLE promotions RENAME COLUMN discount_type TO type;
ALTER TABLE promotions RENAME COLUMN discount_value TO value;
