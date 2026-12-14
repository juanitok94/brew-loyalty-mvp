"use client";

// High Five demo keeps every card in this browser's localStorage.
// Nothing is sent to the server or the shared Supabase database,
// so the demo can't touch Odds or Flora data.

import { useCallback, useEffect, useState } from "react";

export const PUNCHES_REQUIRED = 16; // "Get stamped 16 times for a free coffee drink"
const KEY = "high-five-demo-v1";
const EVENT = "high-five-demo-change";

export type DemoCustomer = {
  phone: string;
  name: string;
  punches: number;
  redeemed: number;
  lastVisit: string | null;
};

type Store = Record<string, DemoCustomer>;

// A ready-made card so the staff lookup has something to find on any phone.
// The number is a made-up 555 number that ends in 1589.
export const SAMPLE_CARD: DemoCustomer = {
  phone: "8285551589",
  name: "John",
  punches: 6,
  redeemed: 0,
  lastVisit: null,
};

function read(): Store {
  if (typeof window === "undefined") return {};
  let store: Store;
  try {
    store = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Store;
  } catch {
    store = {};
  }
  if (!store[SAMPLE_CARD.phone]) {
    store[SAMPLE_CARD.phone] = { ...SAMPLE_CARD };
    window.localStorage.setItem(KEY, JSON.stringify(store));
  }
  return store;
}

function write(store: Store) {
  window.localStorage.setItem(KEY, JSON.stringify(store));
  window.dispatchEvent(new Event(EVENT));
}

function today() {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function upsertCustomer(phone: string, name: string): DemoCustomer {
  const store = read();
  const existing = store[phone];
  const customer: DemoCustomer = existing
    ? { ...existing, name: name || existing.name }
    : { phone, name, punches: 0, redeemed: 0, lastVisit: null };
  store[phone] = customer;
  write(store);
  return customer;
}

function update(phone: string, fn: (c: DemoCustomer) => DemoCustomer) {
  const store = read();
  const c = store[phone];
  if (!c) return;
  store[phone] = fn(c);
  write(store);
}

export function addPunch(phone: string) {
  update(phone, (c) =>
    c.punches >= PUNCHES_REQUIRED ? c : { ...c, punches: c.punches + 1, lastVisit: today() },
  );
}

export function removePunch(phone: string) {
  update(phone, (c) => ({ ...c, punches: Math.max(0, c.punches - 1) }));
}

export function redeem(phone: string) {
  update(phone, (c) =>
    c.punches >= PUNCHES_REQUIRED
      ? { ...c, punches: 0, redeemed: c.redeemed + 1, lastVisit: today() }
      : c,
  );
}

export function resetDemo() {
  write({});
}

export function findByLast4(last4: string): DemoCustomer[] {
  return Object.values(read()).filter((c) => c.phone.endsWith(last4));
}

/** Live view of the demo store: re-reads on changes in this tab and other tabs. */
export function useDemoStore(): Store {
  const [store, setStore] = useState<Store>({});
  const refresh = useCallback(() => setStore(read()), []);
  useEffect(() => {
    refresh();
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    const id = window.setInterval(refresh, 2000);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
      window.clearInterval(id);
    };
  }, [refresh]);
  return store;
}

export function formatPhone(digits: string) {
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
}
