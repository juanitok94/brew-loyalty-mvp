import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { findLoyaltyShop } from "@/lib/shops";
import { toBranding } from "@/lib/branding";
import { ShopProvider } from "@/components/ShopProvider";

type Props = { params: Promise<{ shop: string }> };

async function loadBranding(params: Props["params"]) {
  const { shop: slug } = await params;
  const shop = await findLoyaltyShop(slug);
  if (!shop) notFound();
  return toBranding(shop);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await loadBranding(params);
  const title = `${b.name} — Loyalty Card`;
  const description = `Your digital loyalty stamp card for ${b.name}, ${b.location}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [b.logoUrl] },
    manifest: `/${b.slug}/app-manifest`,
    icons: { apple: b.logoUrl },
    appleWebApp: { capable: true, statusBarStyle: "default", title: b.name },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const b = await loadBranding(params);
  return b.primaryColor ? { themeColor: b.primaryColor } : {};
}

export default async function ShopLayout({ children, params }: Props & { children: React.ReactNode }) {
  const branding = await loadBranding(params);
  const vars = branding.primaryColor
    ? ({
        "--heading": branding.primaryColor,
        "--brown": branding.primaryColor,
        "--brown-dark": branding.primaryColor,
        "--stamp-filled": branding.primaryColor,
      } as React.CSSProperties)
    : undefined;

  return (
    <ShopProvider branding={branding}>
      <div style={{ ...vars, display: "contents" }}>{children}</div>
    </ShopProvider>
  );
}
