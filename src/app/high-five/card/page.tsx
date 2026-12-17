import type { Metadata } from "next";
import { CardClient } from "./CardClient";
import { cleanName, cleanPhone } from "../_lib/install-link";

type Props = { searchParams: Promise<{ phone?: string; name?: string }> };

// Point "Add to Home Screen" / "Install app" at a manifest for this card,
// so the installed app opens to the card rather than the blank sign-up page.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const phone = cleanPhone(sp.phone);
  if (!phone) return {};
  const q = new URLSearchParams({ phone });
  const name = cleanName(sp.name);
  if (name) q.set("name", name);
  return { manifest: `/high-five/app-manifest?${q.toString()}` };
}

export default function HighFiveCardPage() {
  return <CardClient />;
}
