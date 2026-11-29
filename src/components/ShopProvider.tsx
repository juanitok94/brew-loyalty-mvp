"use client";

import { createContext, useContext } from "react";
import type { Branding } from "@/lib/branding";

const ShopContext = createContext<Branding | null>(null);

export function ShopProvider({ branding, children }: { branding: Branding; children: React.ReactNode }) {
  return <ShopContext.Provider value={branding}>{children}</ShopContext.Provider>;
}

export function useShop(): Branding {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop must be used inside [shop] layout");
  return shop;
}
