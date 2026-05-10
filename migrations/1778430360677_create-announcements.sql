-- Up Migration: announcements table for the storefront top banner
CREATE TABLE announcements (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message             TEXT NOT NULL,
  is_active           BOOLEAN NOT NULL DEFAULT true,
  market_id           UUID REFERENCES markets(id) ON DELETE CASCADE,
  language_code       VARCHAR(5),
  display_order       INTEGER NOT NULL DEFAULT 0,
  cycle_interval_ms   INTEGER NOT NULL DEFAULT 5000,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_announcements_filters
  ON announcements (is_active, market_id, language_code, display_order);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON announcements
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- Down Migration
DROP TRIGGER IF EXISTS trg_announcements_updated_at ON announcements;
DROP INDEX IF EXISTS idx_announcements_filters;
DROP TABLE IF EXISTS announcements;
