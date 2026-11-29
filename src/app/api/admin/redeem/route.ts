import { NextRequest, NextResponse } from "next/server";
import { redeemReward, normalizePhone } from "@/lib/stamps";
import { authorizeAdmin } from "@/lib/admin-request";

export async function POST(req: NextRequest) {
  const auth = await authorizeAdmin(req);
  if (!auth.ok) return auth.response;
  const { phone } = auth.body;

  if (typeof phone !== "string" || !phone) {
    return NextResponse.json({ error: "phone required" }, { status: 400 });
  }

  const normalized = normalizePhone(phone);
  const customer = await redeemReward(auth.shop.slug, normalized);
  if (!customer) {
    return NextResponse.json({ error: "Not enough stamps to redeem" }, { status: 400 });
  }
  return NextResponse.json({ phone: normalized, ...customer });
}
