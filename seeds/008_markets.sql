-- Markets: European + North American markets
INSERT INTO markets (id, code, name, country_code, currency_code, is_default, is_active) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'fr', 'France',        'FR', 'EUR', true,  true),
  ('a0000000-0000-0000-0000-000000000002', 'de', 'Germany',       'DE', 'EUR', false, true),
  ('a0000000-0000-0000-0000-000000000003', 'es', 'Spain',         'ES', 'EUR', false, true),
  ('a0000000-0000-0000-0000-000000000004', 'it', 'Italy',         'IT', 'EUR', false, true),
  ('a0000000-0000-0000-0000-000000000005', 'nl', 'Netherlands',   'NL', 'EUR', false, true),
  ('a0000000-0000-0000-0000-000000000006', 'be', 'Belgium',       'BE', 'EUR', false, true),
  ('a0000000-0000-0000-0000-000000000007', 'ch', 'Switzerland',   'CH', 'CHF', false, true),
  ('a0000000-0000-0000-0000-000000000008', 'uk', 'United Kingdom','GB', 'GBP', false, true),
  ('a0000000-0000-0000-0000-000000000009', 'us', 'United States', 'US', 'USD', false, true),
  ('a0000000-0000-0000-0000-000000000010', 'ca', 'Canada',        'CA', 'CAD', false, true)
ON CONFLICT DO NOTHING;

-- Market languages (market ≠ language — e.g. Switzerland has 3 languages, Belgium has 2)
INSERT INTO market_languages (market_id, language_code, is_default) VALUES
  -- France: French
  ('a0000000-0000-0000-0000-000000000001', 'fr', true),
  -- Germany: German
  ('a0000000-0000-0000-0000-000000000002', 'de', true),
  -- Spain: Spanish
  ('a0000000-0000-0000-0000-000000000003', 'es', true),
  -- Italy: Italian
  ('a0000000-0000-0000-0000-000000000004', 'it', true),
  -- Netherlands: Dutch, English
  ('a0000000-0000-0000-0000-000000000005', 'nl', true),
  ('a0000000-0000-0000-0000-000000000005', 'en', false),
  -- Belgium: French, Dutch
  ('a0000000-0000-0000-0000-000000000006', 'fr', true),
  ('a0000000-0000-0000-0000-000000000006', 'nl', false),
  -- Switzerland: German, French, Italian
  ('a0000000-0000-0000-0000-000000000007', 'de', true),
  ('a0000000-0000-0000-0000-000000000007', 'fr', false),
  ('a0000000-0000-0000-0000-000000000007', 'it', false),
  -- United Kingdom: English
  ('a0000000-0000-0000-0000-000000000008', 'en', true),
  -- United States: English, Spanish
  ('a0000000-0000-0000-0000-000000000009', 'en', true),
  ('a0000000-0000-0000-0000-000000000009', 'es', false),
  -- Canada: English, French
  ('a0000000-0000-0000-0000-000000000010', 'en', true),
  ('a0000000-0000-0000-0000-000000000010', 'fr', false)
ON CONFLICT DO NOTHING;
