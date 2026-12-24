import { NextRequest, NextResponse } from "next/server";
import { findLoyaltyShop, type ShopRow } from "@/lib/shops";
import { verifyAdminToken } from "@/lib/auth";

type AdminContext =
  | { ok: true; shop: ShopRow; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function authorizeAdmin(req: NextRequest): Promise<AdminContext> {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const shop = await findLoyaltyShop(String(body.shop ?? ""));
  if (!shop) {
    return { ok: false, response: NextResponse.json({ error: "Shop not found" }, { status: 404 }) };
  }
  if (!(await verifyAdminToken(req, shop))) {
    return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { ok: true, shop, body };
}
