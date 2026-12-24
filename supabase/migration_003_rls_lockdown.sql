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

-- Tables created later by the SQL editor (for example an owner-phone table for the Friday text)
-- also start with no access for the public roles.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

-- Drop any permissive policies an earlier setup may have left behind (listed by the check below).
-- With RLS on and no anon grants they do nothing, but they are clearer gone.
-- Uncomment one line per policy name the check shows:
-- DROP POLICY IF EXISTS "<policy name>" ON <table>;

-- ─── Friday summary: a shop's own weekly totals ───────────────────────────────────────────
-- Shop owners and baristas are not Supabase users; they sign in to the app with their shop's
-- barista token. So "a shop admin reads its own totals" means: the app checks the token, works out
-- the shop, and calls this function with the secret key for that one shop id. Only the server
-- (service_role) may run it, and it returns counts only, never names or phone numbers.
-- Definitions follow the Friday summary design: stamps given = net stamp_delta on stamp_added rows
-- (staff corrections are stamp_added with delta -1); returning = stamped this week and before it;
-- new = first positive stamp at this shop falls in the week.
CREATE OR REPLACE FUNCTION shop_weekly_summary(
  p_shop_id uuid,
  p_week_start timestamptz,
  p_week_end timestamptz
)
RETURNS TABLE (
  stamps_given bigint,
  returning_customers bigint,
  new_members bigint,
  rewards_redeemed bigint
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH wk AS (
    SELECT customer_id, event_type, stamp_delta
    FROM stamp_events
    WHERE shop_id = p_shop_id
      AND created_at >= p_week_start AND created_at < p_week_end
  ),
  first_stamp AS (
    SELECT customer_id, min(created_at) AS first_at
    FROM stamp_events
    WHERE shop_id = p_shop_id AND event_type = 'stamp_added' AND stamp_delta > 0
    GROUP BY customer_id
  )
  SELECT
    coalesce(sum(wk.stamp_delta) FILTER (WHERE wk.event_type = 'stamp_added'), 0)::bigint,
    count(DISTINCT wk.customer_id) FILTER (
      WHERE wk.event_type = 'stamp_added' AND wk.stamp_delta > 0 AND fs.first_at < p_week_start),
    count(DISTINCT wk.customer_id) FILTER (
      WHERE fs.first_at >= p_week_start AND fs.first_at < p_week_end),
    count(*) FILTER (WHERE wk.event_type = 'reward_redeemed')
  FROM wk
  LEFT JOIN first_stamp fs ON fs.customer_id = wk.customer_id;
$$;

REVOKE ALL ON FUNCTION shop_weekly_summary(uuid, timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION shop_weekly_summary(uuid, timestamptz, timestamptz) TO service_role;

COMMIT;

-- ─── Check (read-only) ─────────────────────────────────────────────────────────────────────
-- Every table should show rowsecurity = true, and the second query should return no rows.
-- SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
-- SELECT tablename, policyname, roles, cmd FROM pg_policies WHERE schemaname = 'public';

-- SELECT * FROM shop_weekly_summary('<shop id>', '2026-12-18 05:00+00', '2026-12-25 05:00+00');

-- ─── Undo ────────────────────────────────────────────────────────────────────────────────
-- BEGIN;
-- GRANT SELECT, INSERT, UPDATE, DELETE ON shops, customers, loyalty_cards, stamp_events,
--   shop_admins, passport_checkins, badges, customer_badges TO anon, authenticated;
-- ALTER TABLE shops DISABLE ROW LEVEL SECURITY;  -- repeat for each table above
-- DROP FUNCTION IF EXISTS shop_weekly_summary(uuid, timestamptz, timestamptz);
-- COMMIT;
--
-- Tested on Dec 24 against a local Postgres 16 copy of the schema (made-up data only):
-- see supabase/tests/rls_lockdown_test.sql.
