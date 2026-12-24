-- Local test copy of the live schema, rebuilt from the columns the app code reads and writes.
-- It is NOT the production DDL (that was created in the Supabase dashboard and isn't in the repo).
-- Used only by rls_lockdown_test.sql on a throwaway local Postgres.

-- The three API roles Supabase creates, and the broad default grants it gives them.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
END $$;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;

CREATE TABLE shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  stamps_required int NOT NULL DEFAULT 9
);
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text UNIQUE NOT NULL,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE loyalty_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id),
  customer_id uuid NOT NULL REFERENCES customers(id),
  stamp_count int NOT NULL DEFAULT 0,
  reward_count int NOT NULL DEFAULT 0,
  last_stamp_at timestamptz,
  last_redeem_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, customer_id)
);
CREATE TABLE stamp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id),
  customer_id uuid NOT NULL REFERENCES customers(id),
  loyalty_card_id uuid NOT NULL REFERENCES loyalty_cards(id),
  event_type text NOT NULL,
  stamp_delta int NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
