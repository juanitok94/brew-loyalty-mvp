# SESSION-BRIEF — brew-loyalty-mvp — 2026-11-29 — Flora & Forage digital twin (first operational pilot)

## 0. Guiding principle: digital twin
The paper punch card came first. The digital card mirrors it: same name, same 9 cups, same reward, same look. Do not redesign or rebrand. Anything visual is an image swap (logo / card art), so if the shop wants changes, we swap a file, not code.

## 1. Project snapshot
Digital loyalty stamp card. Live: https://brew-loyalty-mvp.vercel.app · Repo: juanitok94/brew-loyalty-mvp (local: `C:\brew-loyalty-mvp`).
Next.js 15, TypeScript, Tailwind 4, PWA, Supabase Postgres. Today: single-tenant per deploy (`NEXT_PUBLIC_SHOP_SLUG`, default `odds-cafe`), Odds logo hardcoded in `src/app/page.tsx` and `src/app/admin/customer/page.tsx`.
Goal: launch **Flora & Forage** as tenant #1 on a path-based multi-tenant build, demo-ready for management (Kira / Rachel) **Wed Dec 2**.

## 2. Decisions already made (do not re-litigate)
- **Path-based multi-tenant:** one deploy, shop from the URL (`/[shop]/…`), branding from the `shops` row. No per-shop deploys.
- **Name = "Flora & Forage"**, copied from the paper card ("Flora & Forage Coffee/Tea Punch Card"). The seed row is already named `Flora & Forage`; no rename.
- **Slug stays `flora-forage`** (seed file: slug is the canonical join key, never change).
- Reward: 9 stamps, buy 9 get the 10th free, as on the paper card. BYO-cup 10% off is not in v1.
- Work on a new branch (e.g. `forage-tenant`), not `master`. Demo from the Vercel preview URL for that branch; vanity subdomain off peachykeandev.com comes after.
- Odds keeps working, moved under `/odds-cafe/…`.
- Infra: Supabase + Vercel only.

## 3. Decisions still open
- Real logo file. Until then use `public/flora-logo.png` (placeholder cropped from the paper card).
- Who holds the Flora & Forage admin token.

## 4. Task
Move pages under `src/app/[shop]/…`, thread the shop slug through the data layer and API, load name/logo/colors from `shops`, and enable Flora & Forage.

## 5. Constraints / non-goals
- Minimal diff. No badges/passport work, no auth changes, no design exploration.
- Do not break any existing Odds URL.
- Service role key stays server-side only. Never commit `.env.local`.

## 6. What the twin copies from the paper card
- Title: "Flora & Forage Coffee/Tea Punch Card".
- 9 numbered teacups + a FREE cup; filled stamp = punched cup (a star or teacup glyph instead of ☕).
- Small "flora" logo (scalloped frame) as the parent mark.
- White card, black FREE box, sage + lavender accents (approx. `#A9B8A5`, `#B9A6CF`), black `#1F1F1F` for the header.

## 7. Implementation plan
1. `supabase/migration_002_multitenant.sql` (additive, `IF NOT EXISTS`): add `logo_url text`, `primary_color text`, `tagline text` to `shops`.
2. Same file: `UPDATE shops SET loyalty_enabled=true, reward_label='Buy 9, get the 10th free', logo_url='/flora-logo.png', primary_color='#1F1F1F', tagline='Coffee/Tea Punch Card' WHERE slug='flora-forage';` Juan runs this in the Supabase SQL Editor.
3. Move pages into `src/app/[shop]/…`; the `[shop]` layout loads the shop row and calls `notFound()` for unknown or non-loyalty slugs.
4. **Data layer:** replace env-based `getDefaultShop()` in `src/lib/stamps.ts` with a slug parameter; every stamp read/add/redeem and every `/api/*` route takes the shop slug.
5. **Compat redirects:** `/`, `/admin`, `/card`, `/qr` go to `/odds-cafe/…`, carrying query params (`?token`, `?phone`).
6. Per-shop admin token via `shop_admins`; generalize `scripts/generate-barista-qr.mjs` to take slug + token, then generate the Flora & Forage QR.
7. Replace the hardcoded `/odds-logo.png` refs with `shop.logo_url`; show `shop.name` + `shop.tagline` as the card title; colors from the shop row.

## 8. Acceptance test
1. `/flora-forage` shows "Flora & Forage Coffee/Tea Punch Card" with the flora logo; `/odds-cafe` still shows Odds.
2. A stamp added on Flora & Forage lands in its card only (check `loyalty_cards.shop_id`); Odds counts don't change.
3. Stamps persist across refresh and redeploy.
4. Barista QR opens Flora & Forage admin and stamps a card; redeem at 9 resets to 0 and increments `reward_count`.
5. Old Odds URLs (`/`, `/admin?token=…`, `/card?phone=…`, `/qr`) still resolve.
6. `/not-a-shop` returns 404.

## 9. Risks / gotchas
- Biggest silent failure: pages moved but the data layer still on the env default, so Flora & Forage's card reads and writes Odds data. Test #2 catches it.
- `.env.local` likely points at the production Supabase project, so local testing writes real rows. Use a throwaway test phone number and clean it up.
- `STAMPS_REQUIRED` is a global constant (9). Fine here; later read `shops.stamps_required`.

## 10. Do not touch
- Existing Odds data, `stamp_events` history, Supabase Auth (none), the brew-loyalty-demo / -mvp-2 / -mvp-3 repos, `docs/SESSION-BRIEF.md` (previous brief).
