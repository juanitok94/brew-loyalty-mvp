# Brew Loyalty MVP - Project CLAUDE.md

## What this is
A no-app digital punch card for independent coffee shops.
First live pilot: Odds Cafe, West Asheville (Audrie).

## Stack
- Next.js 15 App Router, TypeScript, Tailwind CSS 4
- Supabase (Postgres + Auth + Row Level Security)
- Resend for transactional + weekly email
- Vercel deployment

## Three user types
1. Owner - dashboard, customer list, weekly report
2. Barista - PIN-protected stamp/redeem screen on shared device
3. Customer - punch card view, no login required

## Hard scope rules - do not violate without explicit Juan approval
- No POS integration
- No SMS
- No native apps (PWA only)
- No multi-location features per shop
- No customer login (magic link or phone lookup only)
- No tiered pricing (one price, one product)
- Customer-facing pages show SHOP branding, not Brew Loyalty branding

## Current pilot status
- Odds Cafe (mvp): ACTIVE - barista flow live, weekly emails running
- Rowan (mvp-2): repo exists, parked pending Odds validation
- Dynamite Roasting (mvp-3): repo exists, parked pending Odds validation
- Bad Manners: cold prospect, not started

## How customers and baristas get in (since branch review/hardening)
- Customer: phone + nickname on `/{shop}`. A new number is registered; a number with no nickname
  takes the one typed; otherwise the nickname must match (case-insensitive). On success the server
  sets a signed httpOnly cookie (`bl_card`, holds the customer id). `/{shop}/card` reads the card
  from that cookie via `GET /api/card`. No phone number in any URL; no endpoint returns a card for a
  typed number.
- Barista: `/{shop}/admin?token=…` → token checked by `POST /api/admin/verify` → kept in
  sessionStorage. All barista actions go through `POST /api/admin/[action]`
  (verify, lookup, lookup-last4, stamp, remove-stamp, redeem). Only these give stamps.
- Server enforces: no stamp past `stamps_required`, no redeem before it, and a card that changed
  since it was read is refused (409) instead of double-stamping.
- All data access goes through `src/lib/stamps.ts`, with the server-only secret key.

## Signup form requirements
- Nickname required (min 3 chars) — used for display and identity
- T&C checkbox required before submitting
- Identity: nickname + last 4 digits of phone (collision handling documented in DECISIONS.md)

## Active sprint
See SESSION-BRIEF.md in this directory when present.

## Inherited context
Global PKDO identity and constraints apply.
See global CLAUDE.md for working style, communication preferences, and AI playbook.
