import { NextRequest, NextResponse } from "next/server";
import { cardPath, cleanName, cleanPhone } from "../_lib/install-link";

// A manifest made for one card. When a customer installs the demo from their card,
// the home-screen app opens straight to that card instead of the blank sign-up page.
export function GET(req: NextRequest) {
  const phone = cleanPhone(req.nextUrl.searchParams.get("phone"));
  const name = cleanName(req.nextUrl.searchParams.get("name"));
  const startUrl = phone ? cardPath(phone, name) : "/high-five";

  return NextResponse.json(
    {
      name: "High Five Coffee stamp card",
      short_name: "High Five",
      description: "High Five's stamp card: get stamped 16 times for a free coffee drink",
      id: "/high-five",
      start_url: startUrl,
      scope: "/high-five",
      display: "standalone",
      background_color: "#F4EFE6",
      theme_color: "#F8B54C",
      icons: [
        { src: "/high-five/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/high-five/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } },
  );
}
