-- migration_003_rls_lockdown.sql
-- PROPOSED. Not run. Run it only after John approves, in the Supabase SQL Editor.
--
-- What it does: turns on row-level security for every Brew Loyalty table and gives the public
-- (anon) and signed-in (authenticated) API roles no access at all. No policies are added, so
-- the publishable/anon key can read or write nothing. The app keeps working because the server
-- uses the secret key, which bypasses row-level security.
--
-- What it does NOT do: it does not close the "type a phone number, see the card" hole. That hole
-- was in the app's own /api/stamps route, which runs with the secret key. The code on branch
-- review/hardening closes it (phone + nickname sign-in and a signed cookie).
--
-- ─── STEP 0. Check before running (this is the one thing that can break the live app) ────────
-- In Vercel → brew-loyalty-mvp → Settings → Environment Variables, SUPABASE_SECRET_KEY must be
-- the SECRET key (starts with sb_secret_, or the legacy service_role JWT), in Production AND
-- Preview. On Nov 29 it held the publishable key (sb_publishable_…). If it still does, this
-- migration will make every page fail with "Default shop not found" / "Shop not found".
-- Fix the key first, redeploy, confirm a barista lookup works, then run this.

BEGIN;

ALTER TABLE shops             ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_cards     ENABLE ROW LEVEL SECURITY;
ALTER TABLE stamp_events      ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_admins       ENABLE ROW LEVEL SECURITY;
ALTER TABLE passport_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges            ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_badges   ENABLE ROW LEVEL SECURITY;

-- Belt and braces: no table privileges for the API's public roles either.
REVOKE ALL ON shops, customers, loyalty_cards, stamp_events, shop_admins,
              passport_checkins, badges, customer_badges
  FROM anon, authenticated;

-- Drop any permissive policies an earlier setup may have left behind (listed by the check below).
-- Uncomment one line per policy name the check shows:
-- DROP POLICY IF EXISTS "<policy name>" ON <table>;

COMMIT;

-- ─── Check (read-only) ─────────────────────────────────────────────────────────────────────
-- Every table should show rowsecurity = true, and the second query should return no rows.
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
-- SELECT tablename, policyname, roles, cmd FROM pg_policies WHERE schemaname = 'public';

-- ─── Undo ────────────────────────────────────────────────────────────────────────────────
-- BEGIN;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON shops, customers, loyalty_cards, stamp_events,
--   shop_admins, passport_checkins, badges, customer_badges TO anon, authenticated;
-- ALTER TABLE shops DISABLE ROW LEVEL SECURITY;  -- repeat for each table above
-- COMMIT;
