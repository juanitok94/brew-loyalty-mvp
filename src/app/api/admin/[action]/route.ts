import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-request";
import {
  addStamp,
  adminLookup,
  adminLookupLast4,
  normalizePhone,
  redeemReward,
  removeStamp,
  type ChangeResult,
} from "@/lib/stamps";

// One handler for every barista action. Each request re-checks the shop's barista token.
type Ctx = { params: Promise<{ action: string }> };

const changes = { stamp: addStamp, "remove-stamp": removeStamp, redeem: redeemReward } as const;

function changeResponse(result: ChangeResult) {
  return result.ok
    ? NextResponse.json(result.card)
    : NextResponse.json({ error: result.error }, { status: result.status });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { action } = await params;
  const auth = await authorizeAdmin(req);
  if (!auth.ok) return auth.response;
  const { shop, body } = auth;

  if (action === "verify") return NextResponse.json({ ok: true });

  if (action === "lookup-last4") {
    const last4 = body.last4;
    if (typeof last4 !== "string" || !/^\d{4}$/.test(last4)) {
      return NextResponse.json({ error: "last4 must be exactly 4 digits" }, { status: 400 });
    }
    const matches = await adminLookupLast4(shop, last4);
    return matches.length
      ? NextResponse.json(matches)
      : NextResponse.json({ error: "No customers found" }, { status: 404 });
  }

  const phone = normalizePhone(body.phone);
  if (!phone) return NextResponse.json({ error: "A 10-digit US phone number is required" }, { status: 400 });

  if (action === "lookup") {
    const card = await adminLookup(shop, phone, body.create === true);
    return card ? NextResponse.json(card) : NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  if (action in changes) {
    return changeResponse(await changes[action as keyof typeof changes](shop, phone));
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 404 });
}
