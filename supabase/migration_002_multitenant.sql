-- migration_002_multitenant.sql
-- Path-based multi-tenant branding + enable Flora & Forage.
-- Additive only. Does NOT touch Odds data, loyalty_cards, or stamp_events.
-- Run in Supabase SQL Editor after migration_001_additive.sql and seed_shops.sql.

-- ─── 1. Branding columns on shops ─────────────────────────────────────────────

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS logo_url      text,
  ADD COLUMN IF NOT EXISTS primary_color text,
  ADD COLUMN IF NOT EXISTS tagline       text;

-- ─── 2. Enable Flora & Forage (digital twin of the paper punch card) ──────────

UPDATE shops SET
  loyalty_enabled = true,
  reward_label    = 'Buy 9, get the 10th free',
  logo_url        = '/flora-logo.png',
  primary_color   = '#1F1F1F',
  tagline         = 'Coffee/Tea Punch Card'
WHERE slug = 'flora-forage';

-- ─── Verify ───────────────────────────────────────────────────────────────────
-- SELECT slug, name, loyalty_enabled, stamps_required, reward_label, logo_url, primary_color, tagline
-- FROM shops WHERE loyalty_enabled = true;
--
-- Expected: 2 rows
--   odds-cafe:    branding columns null (app falls back to legacy Odds look)
--   flora-forage: values above, stamps_required = 9
