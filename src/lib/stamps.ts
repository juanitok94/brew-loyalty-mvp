// The only place that reads or writes loyalty data. Every function is scoped to one shop.
import { db } from "@/lib/db";
import type { ShopRow } from "@/lib/shops";

export type CardView = {
  name: string | null;
  last4: string;
  stamps: number;
  redeemed: number;
  lastVisit: string | null; // YYYY-MM-DD of the last stamp, null if none yet
};

// Barista screens also need the full number to act on the card.
export type AdminCardView = CardView & { phone: string };

type Customer = { id: string; phone: string; display_name: string | null };
type Card = { id: string; stamp_count: number; reward_count: number; last_stamp_at: string | null };
type CardUpdates = Partial<Pick<Card, "stamp_count" | "reward_count" | "last_stamp_at">> & {
  last_redeem_at?: string;
};

const CARD_COLUMNS = "id, stamp_count, reward_count, last_stamp_at";

/** US numbers only, stored as E.164 (+1XXXXXXXXXX). Returns null for anything else. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

/** Trimmed nickname, 3 to 40 characters, or null. */
export function cleanNickname(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/\s+/g, " ");
  return name.length >= 3 && name.length <= 40 ? name : null;
}

function sameNickname(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function toView(customer: Customer, card: Card | null): AdminCardView {
  return {
    phone: customer.phone,
    name: customer.display_name,
    last4: customer.phone.slice(-4),
    stamps: card?.stamp_count ?? 0,
    redeemed: card?.reward_count ?? 0,
    lastVisit: card?.last_stamp_at ? card.last_stamp_at.slice(0, 10) : null,
  };
}

function publicView({ phone: _phone, ...rest }: AdminCardView): CardView {
  return rest;
}

async function findCustomer(column: "id" | "phone", value: string): Promise<Customer | null> {
  const { data, error } = await db
    .from("customers")
    .select("id, phone, display_name")
    .eq(column, value)
    .maybeSingle();
  if (error) throw new Error(`Failed to find customer: ${error.message}`);
  return (data as Customer | null) ?? null;
}

async function createCustomer(phone: string, name: string | null): Promise<Customer> {
  const { data, error } = await db
    .from("customers")
    .insert({ phone, display_name: name })
    .select("id, phone, display_name")
    .single();
  if (!error && data) return data as Customer;
  // Two sign-ups for the same number at once: read back the row that won.
  const existing = await findCustomer("phone", phone);
  if (existing) return existing;
  throw new Error(`Failed to create customer: ${error?.message ?? "unknown error"}`);
}

async function findCard(shop: ShopRow, customerId: string): Promise<Card | null> {
  const { data, error } = await db
    .from("loyalty_cards")
    .select(CARD_COLUMNS)
    .eq("shop_id", shop.id)
    .eq("customer_id", customerId)
    .maybeSingle();
  if (error) throw new Error(`Failed to find loyalty card: ${error.message}`);
  return (data as Card | null) ?? null;
}

async function getOrCreateCard(shop: ShopRow, customerId: string): Promise<Card> {
  const existing = await findCard(shop, customerId);
  if (existing) return existing;
  const { data, error } = await db
    .from("loyalty_cards")
    .insert({ shop_id: shop.id, customer_id: customerId, stamp_count: 0, reward_count: 0 })
    .select(CARD_COLUMNS)
    .single();
  if (!error && data) return data as Card;
  const raced = await findCard(shop, customerId);
  if (raced) return raced;
  throw new Error(`Failed to create loyalty card: ${error?.message ?? "unknown error"}`);
}

/**
 * Writes the card only if its stamp count is still what we read, so two taps or two devices
 * can never lose or double a stamp. Returns null if someone else changed it first.
 */
async function updateCardIfUnchanged(card: Card, updates: CardUpdates): Promise<Card | null> {
  const { data, error } = await db
    .from("loyalty_cards")
    .update(updates)
    .eq("id", card.id)
    .eq("stamp_count", card.stamp_count)
    .select(CARD_COLUMNS)
    .maybeSingle();
  if (error) throw new Error(`Failed to update loyalty card: ${error.message}`);
  return (data as Card | null) ?? null;
}

// Logging must never fail the stamp itself: a 500 after a saved stamp makes the barista tap again.
async function logEvent(
  shop: ShopRow,
  customer: Customer,
  card: Card,
  eventType: "stamp_added" | "reward_redeemed",
  stampDelta: number,
  note?: string,
): Promise<void> {
  const { error } = await db.from("stamp_events").insert({
    shop_id: shop.id,
    customer_id: customer.id,
    loyalty_card_id: card.id,
    event_type: eventType,
    stamp_delta: stampDelta,
    note: note ?? null,
  });
  if (error) console.error(`stamp_events insert failed: ${error.message}`);
}

// ─── Customer side ────────────────────────────────────────────────────────────

export type SignInResult =
  | { ok: true; customerId: string; card: CardView }
  | { ok: false; reason: "name_mismatch" };

/**
 * Phone + nickname is the customer's identity. A new number is registered with the nickname;
 * a number with no nickname yet takes this one; otherwise the nickname must match.
 * A different nickname never overwrites the stored one and never reveals the card.
 */
export async function signIn(shop: ShopRow, phone: string, nickname: string): Promise<SignInResult> {
  let customer = await findCustomer("phone", phone);

  if (!customer) {
    customer = await createCustomer(phone, nickname);
  } else if (!customer.display_name) {
    const { error } = await db
      .from("customers")
      .update({ display_name: nickname })
      .eq("id", customer.id)
      .is("display_name", null);
    if (error) throw new Error(`Failed to save nickname: ${error.message}`);
    customer = await findCustomer("id", customer.id);
    if (!customer) throw new Error("Customer disappeared during sign-in");
  }

  if (!customer.display_name || !sameNickname(customer.display_name, nickname)) {
    return { ok: false, reason: "name_mismatch" };
  }

  const card = await getOrCreateCard(shop, customer.id);
  return { ok: true, customerId: customer.id, card: publicView(toView(customer, card)) };
}

/** Read-only: the signed-in customer's card at this shop. Never creates rows. */
export async function getCardForCustomer(shop: ShopRow, customerId: string): Promise<CardView | null> {
  const customer = await findCustomer("id", customerId);
  if (!customer) return null;
  return publicView(toView(customer, await findCard(shop, customer.id)));
}

// ─── Barista side (callers must check the admin token first) ─────────────────

/** Finds a customer by full number. With create, registers the number and a card at this shop. */
export async function adminLookup(
  shop: ShopRow,
  phone: string,
  create: boolean,
): Promise<AdminCardView | null> {
  let customer = await findCustomer("phone", phone);
  if (!customer) {
    if (!create) return null;
    customer = await createCustomer(phone, null);
  }
  const card = create ? await getOrCreateCard(shop, customer.id) : await findCard(shop, customer.id);
  return toView(customer, card);
}

/** This shop's cardholders whose number ends in last4. */
export async function adminLookupLast4(shop: ShopRow, last4: string): Promise<AdminCardView[]> {
  const { data, error } = await db
    .from("loyalty_cards")
    .select(`${CARD_COLUMNS}, customers!inner(id, phone, display_name)`)
    .eq("shop_id", shop.id)
    .like("customers.phone", `%${last4}`);
  if (error) throw new Error(`Lookup failed: ${error.message}`);
  return ((data ?? []) as unknown as (Card & { customers: Customer })[]).map((row) =>
    toView(row.customers, row),
  );
}

export type ChangeResult =
  | { ok: true; card: AdminCardView }
  | { ok: false; status: 404 | 409; error: string };

type Plan =
  | { error: string }
  | { updates: CardUpdates; event: "stamp_added" | "reward_redeemed"; delta: number; note?: string };

async function changeCard(shop: ShopRow, phone: string, plan: (card: Card) => Plan): Promise<ChangeResult> {
  const customer = await findCustomer("phone", phone);
  if (!customer) return { ok: false, status: 404, error: "Customer not found" };
  const card = await getOrCreateCard(shop, customer.id);

  const step = plan(card);
  if ("error" in step) return { ok: false, status: 409, error: step.error };

  const updated = await updateCardIfUnchanged(card, step.updates);
  if (!updated) {
    return { ok: false, status: 409, error: "This card just changed on another device. Look it up again." };
  }
  await logEvent(shop, customer, card, step.event, step.delta, step.note);
  return { ok: true, card: toView(customer, updated) };
}

export function addStamp(shop: ShopRow, phone: string): Promise<ChangeResult> {
  return changeCard(shop, phone, (card) =>
    card.stamp_count >= shop.stamps_required
      ? { error: "The card is full. Redeem the reward first." }
      : {
          updates: { stamp_count: card.stamp_count + 1, last_stamp_at: new Date().toISOString() },
          event: "stamp_added",
          delta: 1,
        },
  );
}

export function removeStamp(shop: ShopRow, phone: string): Promise<ChangeResult> {
  // Logged as stamp_added with delta -1 and an admin_correction note, as the live data already is.
  return changeCard(shop, phone, (card) =>
    card.stamp_count <= 0
      ? { error: "There are no stamps to remove." }
      : { updates: { stamp_count: card.stamp_count - 1 }, event: "stamp_added", delta: -1, note: "admin_correction" },
  );
}

export function redeemReward(shop: ShopRow, phone: string): Promise<ChangeResult> {
  return changeCard(shop, phone, (card) =>
    card.stamp_count < shop.stamps_required
      ? { error: "Not enough stamps to redeem." }
      : {
          updates: { stamp_count: 0, reward_count: card.reward_count + 1, last_redeem_at: new Date().toISOString() },
          event: "reward_redeemed",
          delta: -card.stamp_count,
        },
  );
}
