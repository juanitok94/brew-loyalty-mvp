import { cache } from "react";
import { db } from "@/lib/db";

export type ShopRow = {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  stamps_required: number;
  reward_label: string | null;
  logo_url: string | null;
  primary_color: string | null;
  tagline: string | null;
};

export class ShopNotFoundError extends Error {
  constructor(slug: string) {
    super(`Loyalty shop not found for slug "${slug}"`);
  }
}

export const findLoyaltyShop = cache(async (slug: string): Promise<ShopRow | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;

  const { data, error } = await db
    .from("shops")
    .select(
      "id, slug, name, address, stamps_required, reward_label, logo_url, primary_color, tagline",
    )
    .eq("slug", slug)
    .eq("loyalty_enabled", true)
    .maybeSingle();

  if (error) throw new Error(`Failed to load shop: ${error.message}`);
  return (data as ShopRow | null) ?? null;
});

export async function getLoyaltyShop(slug: string): Promise<ShopRow> {
  const shop = await findLoyaltyShop(slug);
  if (!shop) throw new ShopNotFoundError(slug);
  return shop;
}
