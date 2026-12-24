import { NextRequest, NextResponse } from "next/server";
import { findLoyaltyShop } from "@/lib/shops";
import { cleanNickname, getCardForCustomer, normalizePhone, signIn } from "@/lib/stamps";
import { CARD_COOKIE, CARD_COOKIE_MAX_AGE, readCustomerId, signCustomerId } from "@/lib/session";

const noStore = { "Cache-Control": "no-store" };

// The signed-in customer's own card. No phone number in the request: the cookie says who it is.
export async function GET(req: NextRequest) {
  const shop = await findLoyaltyShop(req.nextUrl.searchParams.get("shop") ?? "");
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });

  const customerId = readCustomerId(req.cookies.get(CARD_COOKIE)?.value);
  const card = customerId ? await getCardForCustomer(shop, customerId) : null;
  if (!card) return NextResponse.json({ error: "Not signed in" }, { status: 401, headers: noStore });

  return NextResponse.json(card, { headers: noStore });
}

// Sign up or sign back in with phone + nickname.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const shop = await findLoyaltyShop(String(body.shop ?? ""));
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });

  const phone = normalizePhone(body.phone);
  const nickname = cleanNickname(body.name);
  if (!phone || !nickname) {
    return NextResponse.json(
      { error: "Enter a 10-digit US phone number and a nickname of at least 3 characters." },
      { status: 400 },
    );
  }

  const result = await signIn(shop, phone, nickname);
  if (!result.ok) {
    // The stored nickname is never shown or overwritten here.
    return NextResponse.json(
      { error: "That nickname doesn't match this number. Try the nickname you signed up with, or ask your barista." },
      { status: 403 },
    );
  }

  const res = NextResponse.json(result.card, { headers: noStore });
  res.cookies.set(CARD_COOKIE, signCustomerId(result.customerId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CARD_COOKIE_MAX_AGE,
  });
  return res;
}
