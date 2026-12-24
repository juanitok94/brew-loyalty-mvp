import { NextRequest } from "next/server";
import { timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { ShopRow } from "@/lib/shops";

function sameString(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function verifyAdminToken(req: NextRequest, shop: ShopRow): Promise<boolean> {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return false;
  const token = header.slice(7);
  if (!token) return false;

  // Odds' printed barista QR predates shop_admins.
  const legacy = process.env.ODDS_ADMIN_TOKEN;
  if (shop.slug === "odds-cafe" && legacy && sameString(token, legacy)) return true;

  const { data, error } = await db
    .from("shop_admins")
    .select("password_hash")
    .eq("shop_id", shop.id);

  if (error || !data) return false;

  for (const row of data as { password_hash: string }[]) {
    if (await bcrypt.compare(token, row.password_hash)) return true;
  }
  return false;
}
