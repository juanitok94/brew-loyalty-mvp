import { createHmac, timingSafeEqual } from "crypto";

// The customer's card is remembered by a signed, httpOnly cookie that holds their customer id.
// Nothing to type or keep: it is set when they sign in with phone + nickname.
export const CARD_COOKIE = "bl_card";
export const CARD_COOKIE_MAX_AGE = 60 * 60 * 24 * 400; // 400 days, the most browsers allow

function signingKey(): Buffer {
  // A dedicated secret is best; falling back to the server-only Supabase key avoids a new env var.
  const secret = process.env.CARD_COOKIE_SECRET ?? process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Missing CARD_COOKIE_SECRET");
  return createHmac("sha256", "brew-loyalty:card-cookie").update(secret).digest();
}

function mac(customerId: string): string {
  return createHmac("sha256", signingKey()).update(customerId).digest("base64url");
}

export function signCustomerId(customerId: string): string {
  return `${customerId}.${mac(customerId)}`;
}

export function readCustomerId(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const dot = cookieValue.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = cookieValue.slice(0, dot);
  const given = Buffer.from(cookieValue.slice(dot + 1));
  const expected = Buffer.from(mac(id));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return id;
}
