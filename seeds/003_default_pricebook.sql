-- Seed: Default pricebook and inventory location

INSERT INTO pricebooks (id, name, description, currency, is_default, is_active, priority)
VALUES (
  'b0000000-0000-0000-0000-000000000001',
  'Default Price List',
  'Default MAD price list for all products',
  'MAD',
  true,
  true,
  0
) ON CONFLICT DO NOTHING;

INSERT INTO inventory_locations (id, name, address, is_active)
VALUES (
  'c0000000-0000-0000-0000-000000000001',
  'Main Warehouse - Casablanca',
  'Zone Industrielle, Ain Sebaa, Casablanca, Morocco',
  true
) ON CONFLICT DO NOTHING;
