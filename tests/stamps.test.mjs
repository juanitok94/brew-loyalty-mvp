// Logic tests for src/lib/stamps.ts and src/lib/session.ts against the in-memory fake database.
// Run: node --experimental-strip-types --import ./tests/register.mjs --test tests/
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { tables, faults, reset } from "./fake-db.mjs";
import * as stamps from "../src/lib/stamps.ts";

process.env.CARD_COOKIE_SECRET = "test-only-secret";
const session = await import("../src/lib/session.ts");

const shopA = { id: "shop-a", slug: "test-shop-a", name: "Test Shop A", stamps_required: 3 };
const shopB = { id: "shop-b", slug: "test-shop-b", name: "Test Shop B", stamps_required: 7 };
const PHONE = "+18285550123";

beforeEach(() => reset());

test("phone numbers: only US 10 or 11 digits are accepted", () => {
  assert.equal(stamps.normalizePhone("(828) 555-0123"), PHONE);
  assert.equal(stamps.normalizePhone("1-828-555-0123"), PHONE);
  assert.equal(stamps.normalizePhone("555-0123"), null);
  assert.equal(stamps.normalizePhone("123456789012345"), null);
  assert.equal(stamps.normalizePhone(undefined), null);
});

test("nicknames: trimmed, 3 to 40 characters", () => {
  assert.equal(stamps.cleanNickname("  Sam   B "), "Sam B");
  assert.equal(stamps.cleanNickname("Al"), null);
  assert.equal(stamps.cleanNickname("x".repeat(41)), null);
});

test("sign-up registers the number and returns no phone number", async () => {
  const r = await stamps.signIn(shopA, PHONE, "Jazz");
  assert.equal(r.ok, true);
  assert.equal(r.card.last4, "0123");
  assert.equal(r.card.stamps, 0);
  assert.equal("phone" in r.card, false);
  assert.equal(tables.customers.length, 1);
  assert.equal(tables.loyalty_cards.length, 1);
});

test("a different nickname is refused and does not overwrite the stored one", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  const r = await stamps.signIn(shopA, PHONE, "Intruder");
  assert.deepEqual(r, { ok: false, reason: "name_mismatch" });
  assert.equal(tables.customers[0].display_name, "Jazz");
});

test("the same nickname in any case signs back in", async () => {
  const first = await stamps.signIn(shopA, PHONE, "Jazz");
  const again = await stamps.signIn(shopA, PHONE, "  jAZZ ");
  assert.equal(again.ok, true);
  assert.equal(again.customerId, first.customerId);
});

test("an existing customer with no nickname takes the first one typed", async () => {
  tables.customers.push({ id: "c-old", phone: PHONE, display_name: null });
  const r = await stamps.signIn(shopA, PHONE, "Regular");
  assert.equal(r.ok, true);
  assert.equal(tables.customers[0].display_name, "Regular");
  assert.equal((await stamps.signIn(shopA, PHONE, "Someone")).ok, false);
});

test("reading a card never creates rows, even at another shop", async () => {
  const { customerId } = await stamps.signIn(shopA, PHONE, "Jazz");
  const card = await stamps.getCardForCustomer(shopB, customerId);
  assert.equal(card.stamps, 0);
  assert.equal(tables.loyalty_cards.length, 1);
  assert.equal(await stamps.getCardForCustomer(shopA, "no-such-id"), null);
});

test("stamping adds one, logs it, and stops at the shop's target", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  for (let i = 1; i <= 3; i++) {
    const r = await stamps.addStamp(shopA, PHONE);
    assert.equal(r.ok, true);
    assert.equal(r.card.stamps, i);
  }
  const full = await stamps.addStamp(shopA, PHONE);
  assert.equal(full.ok, false);
  assert.equal(full.status, 409);
  assert.equal(tables.stamp_events.filter((e) => e.stamp_delta === 1).length, 3);
});

test("two devices stamping at once give one stamp, not two or zero", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  const results = await Promise.all([stamps.addStamp(shopA, PHONE), stamps.addStamp(shopA, PHONE)]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(results.filter((r) => !r.ok && r.status === 409).length, 1);
  assert.equal(tables.loyalty_cards[0].stamp_count, 1);
  assert.equal(tables.stamp_events.length, 1);
});

test("a failed event log does not fail a saved stamp", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  faults.failEventInsert = true;
  const errors = [];
  const original = console.error;
  console.error = (m) => errors.push(m);
  try {
    const r = await stamps.addStamp(shopA, PHONE);
    assert.equal(r.ok, true);
    assert.equal(r.card.stamps, 1);
  } finally {
    console.error = original;
  }
  assert.equal(errors.length, 1);
});

test("removing a stamp logs a -1 correction and keeps the last visit", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  assert.equal((await stamps.removeStamp(shopA, PHONE)).status, 409);
  const stamped = await stamps.addStamp(shopA, PHONE);
  const removed = await stamps.removeStamp(shopA, PHONE);
  assert.equal(removed.card.stamps, 0);
  assert.equal(removed.card.lastVisit, stamped.card.lastVisit);
  const last = tables.stamp_events.at(-1);
  assert.equal(last.event_type, "stamp_added");
  assert.equal(last.stamp_delta, -1);
  assert.equal(last.note, "admin_correction");
});

test("redeeming needs a full card, then resets it and counts the reward", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  await stamps.addStamp(shopA, PHONE);
  assert.equal((await stamps.redeemReward(shopA, PHONE)).status, 409);
  await stamps.addStamp(shopA, PHONE);
  await stamps.addStamp(shopA, PHONE);
  const r = await stamps.redeemReward(shopA, PHONE);
  assert.equal(r.ok, true);
  assert.equal(r.card.stamps, 0);
  assert.equal(r.card.redeemed, 1);
  assert.equal(tables.stamp_events.at(-1).stamp_delta, -3);
});

test("barista last-4 lookup only finds this shop's cardholders", async () => {
  await stamps.signIn(shopA, PHONE, "Jazz");
  await stamps.signIn(shopB, "+18285559123", "Other");
  const a = await stamps.adminLookupLast4(shopA, "0123");
  assert.equal(a.length, 1);
  assert.equal(a[0].name, "Jazz");
  assert.equal((await stamps.adminLookupLast4(shopA, "9123")).length, 0);
});

test("barista lookup by full number only creates when asked", async () => {
  assert.equal(await stamps.adminLookup(shopA, PHONE, false), null);
  assert.equal(tables.customers.length, 0);
  const made = await stamps.adminLookup(shopA, PHONE, true);
  assert.equal(made.stamps, 0);
  assert.equal(tables.loyalty_cards.length, 1);
});

test("stamping an unknown number is refused, not created", async () => {
  const r = await stamps.addStamp(shopA, PHONE);
  assert.equal(r.status, 404);
  assert.equal(tables.customers.length, 0);
});

test("card cookie: signed value round-trips, tampering is refused", () => {
  const value = session.signCustomerId("customer-123");
  assert.equal(session.readCustomerId(value), "customer-123");
  assert.equal(session.readCustomerId(value.replace("customer-123", "customer-999")), null);
  assert.equal(session.readCustomerId(value.slice(0, -2) + "xx"), null);
  assert.equal(session.readCustomerId("customer-123"), null);
  assert.equal(session.readCustomerId(undefined), null);
});
