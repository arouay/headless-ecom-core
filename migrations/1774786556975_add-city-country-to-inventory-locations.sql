-- Up Migration
ALTER TABLE inventory_locations
  ADD COLUMN city VARCHAR(200),
  ADD COLUMN country VARCHAR(100);

-- Down Migration
ALTER TABLE inventory_locations
  DROP COLUMN IF EXISTS city,
  DROP COLUMN IF EXISTS country;