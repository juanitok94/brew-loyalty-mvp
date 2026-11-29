import { NextRequest, NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-request";

export async function POST(req: NextRequest) {
  const auth = await authorizeAdmin(req);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ ok: true });
}
