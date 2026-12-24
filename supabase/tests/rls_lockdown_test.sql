-- Run on a throwaway local Postgres 16, never on Supabase:
--   psql -v ON_ERROR_STOP=1 -d <empty test db> -f supabase/tests/rls_lockdown_test.sql
-- Made-up data only. Fails loudly (non-zero exit) if any check is wrong.
\set ON_ERROR_STOP on
\i supabase/tests/base_schema_for_tests.sql
\i supabase/migration_001_additive.sql
\i supabase/migration_002_multitenant.sql
\i supabase/migration_003_rls_lockdown.sql

-- Made-up shops, customers and a week of events (week = Fri Dec 18 to Thu Dec 24, Eastern).
INSERT INTO shops (id, slug, name) VALUES
  ('00000000-0000-0000-0000-00000000000a', 'test-shop-a', 'Test Shop A'),
  ('00000000-0000-0000-0000-00000000000b', 'test-shop-b', 'Test Shop B');
INSERT INTO customers (id, phone, display_name) VALUES
  ('00000000-0000-0000-0000-000000000001', '+18285550001', 'Old Regular'),
  ('00000000-0000-0000-0000-000000000002', '+18285550002', 'Newbie'),
  ('00000000-0000-0000-0000-000000000003', '+18285550003', 'Lapsed'),
  ('00000000-0000-0000-0000-000000000004', '+18285550004', 'Other Shop');
INSERT INTO loyalty_cards (id, shop_id, customer_id) VALUES
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000003'),
  ('00000000-0000-0000-0000-0000000000c4', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000004');
INSERT INTO stamp_events (shop_id, customer_id, loyalty_card_id, event_type, stamp_delta, note, created_at) VALUES
  -- Old Regular: stamped in November and twice this week, one staff correction this week
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','stamp_added', 1, NULL, '2026-11-20 15:00+00'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','stamp_added', 1, NULL, '2026-12-19 15:00+00'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','stamp_added', 1, NULL, '2026-12-22 15:00+00'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','stamp_added',-1, 'admin_correction', '2026-12-22 15:01+00'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000c1','reward_redeemed',-9, NULL, '2026-12-23 15:00+00'),
  -- Newbie: first stamp this week
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000c2','stamp_added', 1, NULL, '2026-12-20 18:00+00'),
  -- Lapsed: only before the week, and one just after it ends (Fri 12:30 AM Eastern)
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000c3','stamp_added', 1, NULL, '2026-12-01 15:00+00'),
  ('00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000c3','stamp_added', 1, NULL, '2026-12-25 05:30+00'),
  -- Another shop's customer this week: must not count for shop A
  ('00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000c4','stamp_added', 1, NULL, '2026-12-21 15:00+00');

-- 1. Every table has RLS on.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity) THEN
    RAISE EXCEPTION 'FAIL: a table has row-level security off';
  END IF;
  RAISE NOTICE 'PASS 1: row-level security on for every table';
END $$;

-- 2. The public roles can read and write nothing.
DO $$
DECLARE t text; r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    FOREACH t IN ARRAY ARRAY['shops','customers','loyalty_cards','stamp_events','shop_admins',
                             'passport_checkins','badges','customer_badges'] LOOP
      IF has_table_privilege(r, 'public.' || t, 'SELECT') OR has_table_privilege(r, 'public.' || t, 'INSERT')
         OR has_table_privilege(r, 'public.' || t, 'UPDATE') OR has_table_privilege(r, 'public.' || t, 'DELETE') THEN
        RAISE EXCEPTION 'FAIL: % still has access to %', r, t;
      END IF;
    END LOOP;
    IF has_function_privilege(r, 'shop_weekly_summary(uuid,timestamptz,timestamptz)', 'EXECUTE') THEN
      RAISE EXCEPTION 'FAIL: % can run shop_weekly_summary', r;
    END IF;
  END LOOP;
  RAISE NOTICE 'PASS 2: anon and authenticated have no table or summary access';
END $$;

-- 3. Same check by actually trying, as anon.
SET ROLE anon;
DO $$ BEGIN
  PERFORM 1 FROM customers;
  RAISE EXCEPTION 'FAIL: anon could read customers';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS 3: anon reading customers is refused';
END $$;
RESET ROLE;

-- 4. The server (service_role, which the secret key uses) still reads, writes and gets the totals.
SET ROLE service_role;
DO $$
DECLARE s record;
BEGIN
  PERFORM 1 FROM customers WHERE phone = '+18285550001';
  UPDATE loyalty_cards SET stamp_count = stamp_count WHERE id = '00000000-0000-0000-0000-0000000000c1';
  SELECT * INTO s FROM shop_weekly_summary('00000000-0000-0000-0000-00000000000a',
    '2026-12-18 05:00+00', '2026-12-25 05:00+00');
  -- stamps: +1 +1 -1 (Old Regular) +1 (Newbie) = 2; returning: Old Regular = 1; new: Newbie = 1; redeemed: 1
  IF s.stamps_given <> 2 OR s.returning_customers <> 1 OR s.new_members <> 1 OR s.rewards_redeemed <> 1 THEN
    RAISE EXCEPTION 'FAIL: weekly summary was %', s;
  END IF;
  RAISE NOTICE 'PASS 4: server reads and writes; shop A week = 2 stamps, 1 returning, 1 new, 1 redeemed';
END $$;
RESET ROLE;
