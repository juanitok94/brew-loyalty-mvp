import { NextRequest, NextResponse } from "next/server";
import { upsertCustomer, normalizePhone } from "@/lib/stamps";
import { findLoyaltyShop } from "@/lib/shops";

export async function GET(req: NextRequest) {
  const phone = req.nextUrl.searchParams.get("phone");
  const shop = await findLoyaltyShop(req.nextUrl.searchParams.get("shop") ?? "");
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  if (!phone) {
    return NextResponse.json({ error: "phone required" }, { status: 400 });
  }
  const normalized = normalizePhone(phone);
  const customer = await upsertCustomer(shop.slug, normalized);
  return NextResponse.json({ phone: normalized, ...customer });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { phone, name } = body;
  const shop = await findLoyaltyShop(String(body.shop ?? ""));
  if (!shop) {
    return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  }
  if (!phone) {
    return NextResponse.json({ error: "phone required" }, { status: 400 });
  }
  const normalized = normalizePhone(phone);
  const customer = await upsertCustomer(shop.slug, normalized, name);
  return NextResponse.json({ phone: normalized, ...customer });
}
