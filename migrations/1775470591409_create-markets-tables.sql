-- Up migration
CREATE TABLE markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(5) NOT NULL UNIQUE,          -- e.g. 'fr', 'de', 'us', 'ch'
  name VARCHAR(100) NOT NULL,               -- e.g. 'France', 'Germany'
  country_code VARCHAR(2) NOT NULL,         -- ISO 3166-1 alpha-2
  currency_code VARCHAR(3) NOT NULL,        -- ISO 4217
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE market_languages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id UUID NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  language_code VARCHAR(5) NOT NULL,        -- ISO 639-1, e.g. 'en', 'fr', 'de'
  is_default BOOLEAN DEFAULT false,
  UNIQUE (market_id, language_code)
);

CREATE TRIGGER set_markets_updated_at
  BEFORE UPDATE ON markets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Ensure only one default market
CREATE UNIQUE INDEX idx_markets_single_default ON markets (is_default) WHERE is_default = true;

-- Ensure only one default language per market
CREATE UNIQUE INDEX idx_market_languages_single_default ON market_languages (market_id) WHERE is_default = true;

-- Down migration
DROP TABLE IF EXISTS market_languages;
DROP TABLE IF EXISTS markets;
