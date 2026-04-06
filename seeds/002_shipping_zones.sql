-- Seed: Shipping zones and rates for European + North American markets

-- Zone 1: France Domestic
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000001', 'France Domestic', '{FR}', true);

-- Zone 2: Western Europe (EUR countries)
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000002', 'Western Europe', '{DE,ES,IT,NL,BE,AT,PT,IE}', true);

-- Zone 3: Switzerland & United Kingdom
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000003', 'Switzerland & UK', '{CH,GB}', true);

-- Zone 4: Rest of Europe
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000004', 'Rest of Europe', '{SE,DK,NO,FI,PL,CZ,GR,RO,HU}', true);

-- Zone 5: North America
INSERT INTO shipping_zones (id, name, countries, is_active)
VALUES ('a0000000-0000-0000-0000-000000000005', 'North America', '{US,CA}', true);

-- Rates for Zone 1 (France Domestic)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Colissimo Standard', 'colissimo', 0, 500, 4.95, 2, 3),
  ('a0000000-0000-0000-0000-000000000001', 'Colissimo Standard', 'colissimo', 501, 2000, 6.95, 2, 3),
  ('a0000000-0000-0000-0000-000000000001', 'Colissimo Standard', 'colissimo', 2001, 5000, 8.95, 2, 4),
  ('a0000000-0000-0000-0000-000000000001', 'Express', 'chronopost', 0, 5000, 12.95, 1, 1);

-- Rates for Zone 2 (Western Europe)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000002', 'Standard Europe', 'colissimo', 0, 500, 9.95, 3, 5),
  ('a0000000-0000-0000-0000-000000000002', 'Standard Europe', 'colissimo', 501, 2000, 12.95, 3, 5),
  ('a0000000-0000-0000-0000-000000000002', 'Standard Europe', 'colissimo', 2001, 5000, 16.95, 4, 7),
  ('a0000000-0000-0000-0000-000000000002', 'Express Europe', 'dhl', 0, 5000, 24.95, 1, 3);

-- Rates for Zone 3 (Switzerland & UK)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000003', 'Standard', 'dhl', 0, 500, 12.95, 4, 7),
  ('a0000000-0000-0000-0000-000000000003', 'Standard', 'dhl', 501, 2000, 16.95, 4, 7),
  ('a0000000-0000-0000-0000-000000000003', 'Standard', 'dhl', 2001, 5000, 22.95, 5, 8),
  ('a0000000-0000-0000-0000-000000000003', 'Express', 'dhl', 0, 5000, 34.95, 2, 3);

-- Rates for Zone 4 (Rest of Europe)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000004', 'Standard', 'dhl', 0, 500, 14.95, 5, 10),
  ('a0000000-0000-0000-0000-000000000004', 'Standard', 'dhl', 501, 2000, 19.95, 5, 10),
  ('a0000000-0000-0000-0000-000000000004', 'Standard', 'dhl', 2001, 5000, 27.95, 7, 14);

-- Rates for Zone 5 (North America)
INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max)
VALUES
  ('a0000000-0000-0000-0000-000000000005', 'Standard International', 'dhl', 0, 500, 19.95, 7, 14),
  ('a0000000-0000-0000-0000-000000000005', 'Standard International', 'dhl', 501, 2000, 29.95, 7, 14),
  ('a0000000-0000-0000-0000-000000000005', 'Standard International', 'dhl', 2001, 5000, 44.95, 10, 21),
  ('a0000000-0000-0000-0000-000000000005', 'Express International', 'dhl', 0, 5000, 59.95, 3, 5);
