-- Markets: European + North American markets
INSERT INTO markets (id, code, name, country_code, currency_code, is_default, is_active) VALUES
  ('m0000000-0000-0000-0000-000000000001', 'fr', 'France',        'FR', 'EUR', true,  true),
  ('m0000000-0000-0000-0000-000000000002', 'de', 'Germany',       'DE', 'EUR', false, true),
  ('m0000000-0000-0000-0000-000000000003', 'es', 'Spain',         'ES', 'EUR', false, true),
  ('m0000000-0000-0000-0000-000000000004', 'it', 'Italy',         'IT', 'EUR', false, true),
  ('m0000000-0000-0000-0000-000000000005', 'nl', 'Netherlands',   'NL', 'EUR', false, true),
  ('m0000000-0000-0000-0000-000000000006', 'be', 'Belgium',       'BE', 'EUR', false, true),
  ('m0000000-0000-0000-0000-000000000007', 'ch', 'Switzerland',   'CH', 'CHF', false, true),
  ('m0000000-0000-0000-0000-000000000008', 'uk', 'United Kingdom','GB', 'GBP', false, true),
  ('m0000000-0000-0000-0000-000000000009', 'us', 'United States', 'US', 'USD', false, true),
  ('m0000000-0000-0000-0000-000000000010', 'ca', 'Canada',        'CA', 'CAD', false, true)
ON CONFLICT DO NOTHING;

-- Market languages (market ≠ language — e.g. Switzerland has 3 languages, Belgium has 2)
INSERT INTO market_languages (market_id, language_code, is_default) VALUES
  -- France: French
  ('m0000000-0000-0000-0000-000000000001', 'fr', true),
  -- Germany: German
  ('m0000000-0000-0000-0000-000000000002', 'de', true),
  -- Spain: Spanish
  ('m0000000-0000-0000-0000-000000000003', 'es', true),
  -- Italy: Italian
  ('m0000000-0000-0000-0000-000000000004', 'it', true),
  -- Netherlands: Dutch, English
  ('m0000000-0000-0000-0000-000000000005', 'nl', true),
  ('m0000000-0000-0000-0000-000000000005', 'en', false),
  -- Belgium: French, Dutch
  ('m0000000-0000-0000-0000-000000000006', 'fr', true),
  ('m0000000-0000-0000-0000-000000000006', 'nl', false),
  -- Switzerland: German, French, Italian
  ('m0000000-0000-0000-0000-000000000007', 'de', true),
  ('m0000000-0000-0000-0000-000000000007', 'fr', false),
  ('m0000000-0000-0000-0000-000000000007', 'it', false),
  -- United Kingdom: English
  ('m0000000-0000-0000-0000-000000000008', 'en', true),
  -- United States: English, Spanish
  ('m0000000-0000-0000-0000-000000000009', 'en', true),
  ('m0000000-0000-0000-0000-000000000009', 'es', false),
  -- Canada: English, French
  ('m0000000-0000-0000-0000-000000000010', 'en', true),
  ('m0000000-0000-0000-0000-000000000010', 'fr', false)
ON CONFLICT DO NOTHING;
