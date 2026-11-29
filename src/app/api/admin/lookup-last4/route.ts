import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authorizeAdmin } from "@/lib/admin-request";

type CardWithCustomer = {
  stamp_count: number;
  reward_count: number;
  last_stamp_at: string | null;
  customers: { phone: string; display_name: string | null };
};

function todayString() {
  return new Date().toISOString().split("T")[0];
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdmin(req);
  if (!auth.ok) return auth.response;
  const { last4 } = auth.body;

  if (typeof last4 !== "string" || !/^\d{4}$/.test(last4)) {
    return NextResponse.json({ error: "last4 must be exactly 4 digits" }, { status: 400 });
  }

  // Only this shop's cardholders — customers are global, so an unscoped search leaks other tenants' customers.
  const { data, error } = await db
    .from("loyalty_cards")
    .select("stamp_count, reward_count, last_stamp_at, customers!inner(phone, display_name)")
    .eq("shop_id", auth.shop.id)
    .ilike("customers.phone", `%${last4}`);

  if (error) {
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "No customers found" }, { status: 404 });
  }

  const results = (data as unknown as CardWithCustomer[]).map((c) => ({
    phone: c.customers.phone,
    name: c.customers.display_name,
    stamps: c.stamp_count,
    lastVisit: c.last_stamp_at ? c.last_stamp_at.split("T")[0] : todayString(),
    redeemed: c.reward_count,
  }));

  return NextResponse.json(results);
}
