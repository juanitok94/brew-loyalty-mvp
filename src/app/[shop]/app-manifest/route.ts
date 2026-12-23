import { NextResponse } from "next/server";
import { findLoyaltyShop } from "@/lib/shops";
import { toBranding } from "@/lib/branding";

// Each shop's "Add to Home Screen" icon is named for that shop and opens that shop's card.
export async function GET(_req: Request, { params }: { params: Promise<{ shop: string }> }) {
  const shop = await findLoyaltyShop((await params).shop);
  if (!shop) return NextResponse.json({ error: "Shop not found" }, { status: 404 });
  const b = toBranding(shop);
  return NextResponse.json(
    {
      name: `${b.name} Loyalty`,
      short_name: b.name,
      description: `Digital loyalty stamp card for ${b.name}`,
      start_url: `/${b.slug}/card`,
      scope: `/${b.slug}`,
      display: "standalone",
      background_color: "#faf8f5",
      theme_color: b.primaryColor ?? "#6B4F36",
      // The shop's own square logo; the old /icon-192.png and /icon-512.png were never committed.
      icons: [{ src: b.logoUrl, sizes: "any", type: "image/png", purpose: "any" }],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
