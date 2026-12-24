import type { ShopRow } from "@/lib/shops";

export type Branding = {
  slug: string;
  name: string;
  logoUrl: string;
  signupTitle: string;
  cardTitle: string;
  baristaTitle: string;
  programName: string;
  subtitle: string | null;
  offerLine: string;
  offerHeadline: string | null;
  qrOffer: string;
  finePrint: string | null;
  location: string;
  primaryColor: string | null;
  stampGlyph: string;
  numberedStamps: boolean;
  stampsRequired: number;
};

// Odds' shops row has no branding columns set; keep its live look byte-for-byte until it's backfilled.
function oddsLegacy(shop: ShopRow): Branding {
  return {
    slug: shop.slug,
    name: "Odds Cafe",
    logoUrl: "/odds-logo.png",
    signupTitle: "Odds Perk Pass Sign-Up",
    cardTitle: "Odds Cafe",
    baristaTitle: "Odds Perk Pass — Barista",
    programName: "Odds Perk Pass",
    subtitle: "West Asheville's favorite cup",
    offerLine: `Buy ${shop.stamps_required} coffee/tea drinks`,
    offerHeadline: "Get the 10th FREE",
    qrOffer: `Buy ${shop.stamps_required} coffees, get 1 FREE`,
    finePrint: "Not valid on smoothies or frappes. One stamp per drink",
    location: "West Asheville, NC",
    primaryColor: null,
    stampGlyph: "☕",
    numberedStamps: false,
    stampsRequired: shop.stamps_required,
  };
}

export function toBranding(shop: ShopRow): Branding {
  if (shop.slug === "odds-cafe" && !shop.tagline) return oddsLegacy(shop);

  const title = shop.tagline ? `${shop.name} ${shop.tagline}` : shop.name;
  const offerLine = shop.reward_label ?? `Buy ${shop.stamps_required}, get the next one free`;
  return {
    slug: shop.slug,
    name: shop.name,
    logoUrl: shop.logo_url ?? "/icon-192.png", // set logo_url for every new shop; this file does not exist
    signupTitle: title,
    cardTitle: title,
    baristaTitle: `${shop.name} — Barista`,
    programName: title,
    subtitle: null,
    offerLine,
    offerHeadline: null,
    qrOffer: offerLine,
    finePrint: null,
    location: shop.address ? `${shop.address}, Asheville, NC` : "Asheville, NC",
    primaryColor: shop.primary_color,
    stampGlyph: "★",
    numberedStamps: true,
    stampsRequired: shop.stamps_required,
  };
}
