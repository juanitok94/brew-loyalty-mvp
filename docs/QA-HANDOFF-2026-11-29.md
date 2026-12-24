# QA Handoff: Flora & Forage tenant
**2026-11-29 · branch `forage-tenant` @ `6fe0fe8` · written by Claude (developer) for ChatGPT (independent QA)**

Everything below is based on the code as committed, live database queries, and HTTP tests run today. It does not describe the intended design. Status labels:

- **Tested**: implemented and verified today
- **Untested**: implemented but not verified
- **Not implemented**
- **Unknown**

Secrets, admin tokens and customer phone numbers are left out on purpose.

---

## 0. Headline status

| Item | Status |
|---|---|
| `SUPABASE_SECRET_KEY` fix | **Not done.** Vercel (Production, Preview and Development all share one value) and local `.env.local` still hold a **publishable** key (`sb_publishable_…`), not a secret key (`sb_secret_…`). The env var was last changed 226 days ago. |
| Flora & Forage barista login on preview | **Fails.** Tested: the token from `scripts/barista-qr-flora-forage.png` → `POST /api/admin/verify` returns **401**. |
| Root cause | With the publishable key, row-level security hides `shop_admins`. The app reads 0 rows, so no token can ever match. The code is not at fault. |
| Fix (owner: John) | Copy the `sb_secret_…` key from Supabase (Project Settings → API Keys) into the Vercel `SUPABASE_SECRET_KEY` and into `.env.local`, then redeploy the preview. Then re-run the diagnostic: expect a matching `shop_admins` row and a 200. If no row appears, re-run the INSERT printed by the QR script. |
| Consequence | Every barista-side Flora test (stamping, redeeming, isolation) is **blocked** until this is fixed. |

---

## 1. Deployment access

| Question | Answer | Status |
|---|---|---|
| Customer-facing demo URL | `https://brew-loyalty-mvp-git-forage-tenant-john-keans-projects.vercel.app/flora-forage`. This is the branch alias, so it always tracks the latest `forage-tenant` deploy. Production (`brew-loyalty-mvp.vercel.app`) still runs the old single-tenant `master` code and is unaffected. | Tested (HTTP 200, correct title and logo) |
| Barista testing URL / temporary credential | `<preview>/flora-forage/admin?token=<token>`. To create a temporary QA credential, run `npm run generate:qr -- flora-forage --base=<preview>`. It prints a random token, saves a QR PNG (gitignored) and prints an `INSERT INTO shop_admins …` statement; change `'barista'` to e.g. `'qa-temp'` before running it in Supabase. To revoke it: `DELETE FROM shop_admins WHERE username = 'qa-temp';`. **Blocked by §0.** | Untested (blocked) |
| Is the Vercel preview protected? | **No.** Pages and API routes respond to anonymous requests with no Vercel login. Anyone with the URL can use the customer flow. Barista actions still require a token. | Tested |
| Test database or production data? | **Production.** There is one Supabase project for Production, Preview and Development. Every test write lands in live tables alongside Odds' real customers. Use throwaway phone numbers and have John delete the test rows afterwards. | Tested (env inspection) |
| Is Flora isolated from Odds? | **Partly.** Cards, stamps, events and admin tokens are scoped per shop (`shop_id`). **Customers are global:** one row per phone number, shared across shops, including the nickname (`display_name`). See §6 limitations L4 and L7. | Code reviewed; the stamp-isolation acceptance test is blocked |

Odds baseline for the isolation test (taken 2026-11-29): 23 cards, 32 current stamps, 1 reward redeemed, 82 stamp events. Flora: 0 cards, 0 events.

---

## 2. Business rules

| Question | Answer | Status |
|---|---|---|
| New customer start | **Zero stamps.** There is no complimentary first stamp. | Untested on Flora (unchanged code, live on Odds) |
| Transferring stamps from a paper card | **No dedicated feature.** The only way is for the barista to tap "+ Add Stamp" once per paper punch. Each tap is logged as a normal `stamp_added` event, so transfers can't be told apart from purchases in the data. | Not implemented (workaround only) |
| What happens on the 9th stamp | Customer card: confetti plus "Free drink ready! Show this to your barista". Barista screen: the reward banner appears and **"+ Add Stamp" is replaced by "Redeem Reward"** (the "− Remove Stamp" button stays). The server doesn't cap stamps, though: an API call could push past 9. Today no card in the database is over 9. | Untested on Flora |
| Immediately after redemption | `stamp_count` resets to 0, `reward_count` goes up by 1, `last_redeem_at` is set, and a `reward_redeemed` event is logged. The barista sees "Reward redeemed — card reset to 0 stamps." The customer's card updates on its next 5-second refresh. | Untested on Flora (1 real redemption exists at Odds) |
| Preventing duplicate stamps / redemptions | **Minimal.** The buttons are disabled while a request is in flight, which only protects a single device. There is no server-side rate limit, cooldown or duplicate-request protection. Stamp updates read the count and then write a new value, so two devices stamping the same card at once could lose or double a stamp. A second redemption fails safely because the count is already 0. | Partly implemented; untested |

---

## 3. Customer experience

| Question | Answer | Status |
|---|---|---|
| How a returning customer gets their card | They re-enter their nickname and phone number on `/flora-forage` (the T&C box must be ticked), which opens `/flora-forage/card?phone=…`. Bookmarking that URL also works. | Untested on Flora |
| Cleared cookies / new phone / other browser | No effect. There are no customer cookies or sessions; the card is found by phone number alone, so it can be retrieved from any device. | Code reviewed |
| What stops someone seeing another customer's card | **Nothing.** Anyone who types someone else's phone number sees that person's nickname, stamp count, rewards and last visit. The phone number is also visible in the card URL. Viewing a card for an unregistered number **creates** a customer and card for that number. | Code reviewed; known limitation |
| Phone verification | **None.** The number is just typed in: 10 digits, US format. Signing up again with a different nickname **overwrites** the stored nickname, at every shop. | Code reviewed |
| Does the card update when the barista stamps? | **Polling, not instant.** The card page re-fetches every 5 seconds. A failed refresh briefly replaces the card with "Could not load your card" until the next successful one. | Untested on Flora |

---

## 4. Barista experience

| Question | Answer | Status |
|---|---|---|
| Returning-customer workflow | 1. Scan the barista QR (`/flora-forage/admin?token=…`). The token is checked and stored for that browser tab only, so it is lost when the tab closes. 2. Type the customer's last 4 digits; lookup runs automatically on the 4th digit. 3. The card appears with the nickname, last 4 digits, last visit, rewards and stamp grid. 4. Tap "+ Add Stamp" (or "Redeem Reward" at 9). 5. Tap "Search Another Customer". If there's no match, "Use full number instead" finds or creates the customer. | Untested on Flora (blocked by §0) |
| Duplicate last-4 matches | A picker lists each match as **nickname — full formatted phone number — stamps**. Lookup is scoped to customers who already have a card at Flora (changed today). **Privacy mismatch:** the T&C says staff see "last 4 digits + nickname", but this picker shows the full number. | Untested |
| Correcting a wrong stamp | "− Remove Stamp" subtracts one (never below 0). It is logged as `event_type = 'stamp_added'` with `stamp_delta = -1` and `note = 'admin_correction'`, **not** as `stamp_removed`. It also moves "last visit" to now. There is no undo for a redemption. At Odds, 20 of 82 events are corrections. | Code reviewed; logging works this way in Odds data |
| Internet lost | There is no offline mode or service worker. Actions fail with "Failed to add stamp." and nothing is queued. Risk: if the request reached the server but the reply was lost, a retry causes a **duplicate stamp**. | Code reviewed |
| Revoke a barista credential without redeploying | **Yes, for Flora:** delete the `shop_admins` row. Every API call re-checks the token, so it takes effect on the next tap. **Odds' legacy env token** can only be changed by editing the env var and redeploying. | Code reviewed; untested (blocked) |

---

## 5. Pilot instrumentation

There is no analytics dashboard or reporting in this repo. Everything below has to be queried from Supabase tables.

| Metric | Data that exists today | Caveats | Status |
|---|---|---|---|
| Registered customers | `loyalty_cards` rows for the shop (`created_at`) | Inflated: viewing a card for any number creates one. `customers` is global; 12 of 24 have no nickname. | Data exists |
| Active customers | `loyalty_cards.last_stamp_at` or distinct customers in `stamp_events` | `last_stamp_at` is also moved by corrections | Data exists |
| Stamps issued | `stamp_events` where `stamp_delta > 0` | Must exclude negative-delta corrections, which share `event_type = 'stamp_added'`. Paper-card transfers look like purchases. | Data exists |
| Repeat visits | `stamp_events` grouped by customer and day | No separate visit record; one stamp equals one drink | Derivable |
| Rewards redeemed | `stamp_events` `reward_redeemed`; `loyalty_cards.reward_count` | | Data exists |
| Daily usage | `stamp_events.created_at` grouped by day | Odds: 7 active days, 2026-04-16 → 2026-05-08, **no events since**. Worth confirming before calling Odds "active". | Data exists |
| Corrections and errors | Corrections: `note = 'admin_correction'`. Errors: only Vercel function logs. | No error tracking, no failed-attempt logging | Partial |
| Weekly owner email | No email code in this repo (CLAUDE.md says weekly emails are running) | | Unknown |

Future work, not built: dashboards, per-shop reports, paper-transfer tagging, error tracking, an audit trail of which barista credential acted.

---

## 6. Readiness

### What changed today (commit `6fe0fe8`)
- Path-based multi-tenancy: all pages moved under `/[shop]/…`. The shop layout returns a 404 for slugs that don't exist or aren't loyalty-enabled.
- Data layer and API take the shop slug; `NEXT_PUBLIC_SHOP_SLUG` is no longer used in code (it still exists in Vercel and is harmless).
- Branding comes from the `shops` row (new columns `logo_url`, `primary_color`, `tagline`). Odds keeps its exact current look through a legacy branch in `src/lib/branding.ts`.
- Flora renders as: "Flora & Forage Coffee/Tea Punch Card", flora logo, `#1F1F1F`, ★ punches on numbered stamps, "Buy 9, get the 10th free".
- Per-shop admin tokens via `shop_admins` (bcrypt). Odds' legacy `ODDS_ADMIN_TOKEN` still works.
- Barista last-4 lookup is scoped to the shop's own cardholders; previously it searched every customer.
- Redirects so old Odds URLs (`/`, `/admin`, `/admin/customer`, `/card`, `/qr`, `/terms`) forward to `/odds-cafe/…`, query strings included.
- `scripts/generate-barista-qr.mjs` now takes a slug, an optional token and `--base`, and prints the `shop_admins` INSERT.
- `supabase/migration_002_multitenant.sql`. **John has run it** (confirmed: Flora row is loyalty-enabled and branded).

### What has actually been tested
| Test | Result |
|---|---|
| `next build` (type check plus compile) | Pass |
| Old Odds URLs redirect with query strings (preview) | Pass |
| `/flora-forage` serves Flora title, heading and logo (server HTML) | Pass |
| `/odds-cafe` serves the Odds title, heading and logo | Pass |
| `/not-a-shop` and `/cooperative-coffee-roasters` (seeded, not loyalty-enabled) return 404 | Pass |
| Flora pages `/card`, `/admin`, `/terms`, `/qr` return 200 | Pass (status only; not checked visually) |
| Production `brew-loyalty-mvp.vercel.app` unaffected | Pass (200) |
| Flora barista token verification | **Fail**: 401, see §0 |
| Acceptance tests 2–4 from the brief: stamp isolation, persistence, barista stamp and redeem | **Not run** (blocked) |
| Anything in a real browser or on a phone: layout, colors, polling, confetti, QR printing | **Not run** |
| Odds barista login on the preview (legacy token) | Not run. It should work, because the legacy check doesn't need the database. |

### Known bugs and limitations
| # | Issue | Severity for the demo |
|---|---|---|
| L1 | `SUPABASE_SECRET_KEY` holds a publishable key, so Flora barista login is impossible | **Blocker** |
| L2 | The PWA manifest (`/manifest.json`) is global and Odds-branded ("Odds Cafe", `start_url: "/"`), and Flora pages link to it. "Add to Home Screen" from Flora, especially on Android, can produce an Odds-named icon that opens Odds. | High if the demo includes installing the app |
| L3 | Any card can be viewed by phone number alone, with no verification, and viewing creates rows | Known MVP trade-off |
| L4 | The duplicate-match picker shows the full phone number to staff, contradicting the T&C | Medium (privacy/T&C) |
| L5 | Corrections are logged as `stamp_added` with a negative delta, and they move "last visit" | Low (reporting) |
| L6 | No server-side protection against duplicate stamps; stamp counts can race between devices | Low for a single-iPad pilot |
| L7 | Nicknames are global and get overwritten by a sign-up at any shop | Low |
| L8 | Flora's T&C is Odds' text with names swapped, including "Effective Date: May 2026"; nobody has reviewed it | Medium |
| L9 | Paper-card details not reproduced: the black FREE cup and the sage/lavender accents | Cosmetic |
| L10 | No offline handling; a lost reply invites a duplicate retry | Low |
| L11 | The stamp target is a hard-coded 9 in code (matches both shops' database value) | None today |
| L12 | Testing writes to the production database | Process risk |

### Must be done before Wednesday Dec 2
1. **John:** swap in the `sb_secret_…` key (Vercel, all environments, plus `.env.local`) and redeploy the preview. Claude then re-runs the login diagnostic and expects a 200.
2. Run acceptance tests 1–6 from `docs/SESSION-BRIEF-flora-forage.md` on the preview with a throwaway number, and compare Odds against the baseline in §1.
3. A real-phone walkthrough of the customer and barista flows on Flora.
4. **Decision for John:** fix L2 (manifest) before the demo, or just don't show "Add to Home Screen". The fix is a code change.
5. Review the Flora T&C wording and date (L8). Decide whether the full-number picker (L4) is acceptable.
6. Decide who holds the Flora barista token; delete QA test rows and any `qa-temp` admin row afterwards.
