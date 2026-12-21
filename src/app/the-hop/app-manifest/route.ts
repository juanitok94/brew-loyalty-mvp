import { NextRequest, NextResponse } from "next/server";
import { cardPath, cleanName, cleanPhone } from "../_lib/install-link";

// A manifest made for one card. When a customer installs the demo from their card,
// the home-screen app opens straight to that card instead of the blank sign-up page.
export function GET(req: NextRequest) {
  const phone = cleanPhone(req.nextUrl.searchParams.get("phone"));
  const name = cleanName(req.nextUrl.searchParams.get("name"));
  const startUrl = phone ? cardPath(phone, name) : "/the-hop";

  return NextResponse.json(
    {
      name: "The Hop Ice Cream Club",
      short_name: "The Hop",
      description: "The Hop's Ice Cream Club punch card",
      id: "/the-hop",
      start_url: startUrl,
      scope: "/the-hop",
      display: "standalone",
      background_color: "#FFF8EF",
      theme_color: "#72C9AC",
      icons: [
        { src: "/the-hop/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/the-hop/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } },
  );
}
