-- Seed: Barid Al Maghrib shipping zones and rates

-- Zone 1: Casablanca/Rabat metro
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000001', 'Casablanca/Rabat Metro', '{MA}', true);

-- Zone 2: Morocco domestic
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000002', 'Morocco Domestic', '{MA}', true);

-- Zone 3: International Maghreb
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000003', 'International Maghreb', '{TN,DZ,MR,LY}', true);

-- Zone 4: International Europe
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000004', 'International Europe', '{FR,ES,DE,IT,GB,BE,NL,PT,CH,AT,SE,DK,NO,FI,IE,PL,CZ,GR,RO,HU}', true);

-- Zone 5: International Rest of World
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000005', 'International Rest of World', '{US,CA,BR,CN,JP,KR,AU,IN,SA,AE,EG}', true);

-- Rates for Zone 1 (Casablanca/Rabat Metro)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Standard Local', 'barid_al_maghrib', 0, 500, 15.00, 1, 2),
  ('a0000000-0000-0000-0000-000000000001', 'Standard Local', 'barid_al_maghrib', 501, 2000, 25.00, 1, 2),
  ('a0000000-0000-0000-0000-000000000001', 'Standard Local', 'barid_al_maghrib', 2001, 5000, 35.00, 1, 3),
  ('a0000000-0000-0000-0000-000000000001', 'Express Local', 'barid_al_maghrib', 0, 5000, 50.00, 1, 1);

-- Rates for Zone 2 (Morocco Domestic)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000002', 'Standard National', 'barid_al_maghrib', 0, 500, 25.00, 2, 4),
  ('a0000000-0000-0000-0000-000000000002', 'Standard National', 'barid_al_maghrib', 501, 2000, 35.00, 2, 4),
  ('a0000000-0000-0000-0000-000000000002', 'Standard National', 'barid_al_maghrib', 2001, 5000, 50.00, 3, 5),
  ('a0000000-0000-0000-0000-000000000002', 'Standard National', 'barid_al_maghrib', 5001, 10000, 70.00, 3, 5),
  ('a0000000-0000-0000-0000-000000000002', 'Express National', 'barid_al_maghrib', 0, 5000, 80.00, 1, 2);

-- Rates for Zone 3 (Maghreb)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000003', 'International Maghreb', 'barid_al_maghrib', 0, 500, 80.00, 5, 10),
  ('a0000000-0000-0000-0000-000000000003', 'International Maghreb', 'barid_al_maghrib', 501, 2000, 120.00, 5, 10),
  ('a0000000-0000-0000-0000-000000000003', 'International Maghreb', 'barid_al_maghrib', 2001, 5000, 180.00, 7, 14);

-- Rates for Zone 4 (Europe)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000004', 'International Europe', 'barid_al_maghrib', 0, 500, 120.00, 7, 14),
  ('a0000000-0000-0000-0000-000000000004', 'International Europe', 'barid_al_maghrib', 501, 2000, 180.00, 7, 14),
  ('a0000000-0000-0000-0000-000000000004', 'International Europe', 'barid_al_maghrib', 2001, 5000, 280.00, 10, 21);

-- Rates for Zone 5 (Rest of World)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000005', 'International World', 'barid_al_maghrib', 0, 500, 180.00, 14, 21),
  ('a0000000-0000-0000-0000-000000000005', 'International World', 'barid_al_maghrib', 501, 2000, 280.00, 14, 21),
  ('a0000000-0000-0000-0000-000000000005', 'International World', 'barid_al_maghrib', 2001, 5000, 400.00, 14, 30);
