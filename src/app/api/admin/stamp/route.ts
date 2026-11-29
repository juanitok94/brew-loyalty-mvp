import { NextRequest, NextResponse } from "next/server";
import { addStamp, normalizePhone } from "@/lib/stamps";
import { authorizeAdmin } from "@/lib/admin-request";

export async function POST(req: NextRequest) {
  const auth = await authorizeAdmin(req);
  if (!auth.ok) return auth.response;
  const { phone } = auth.body;

  if (typeof phone !== "string" || !phone) {
    return NextResponse.json({ error: "phone required" }, { status: 400 });
  }

  const normalized = normalizePhone(phone);
  const customer = await addStamp(auth.shop.slug, normalized);
  return NextResponse.json({ phone: normalized, ...customer });
}
