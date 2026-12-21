"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import confetti from "canvas-confetti";
import { HF, HighFiveCard } from "../_components/HighFiveCard";
import { DemoBadge } from "../_components/DemoBadge";
import { PUNCHES_REQUIRED, formatPhone, upsertCustomer, useDemoStore } from "../_lib/demo-store";
import { cleanName, cleanPhone } from "../_lib/install-link";

function CardContent() {
  const router = useRouter();
  const params = useSearchParams();
  const phone = cleanPhone(params.get("phone"));
  const nameFromLink = cleanName(params.get("name"));
  const store = useDemoStore();
  const [loaded, setLoaded] = useState(false);
  const customer = store[phone];
  const celebrated = useRef(false);

  useEffect(() => {
    // useDemoStore fills on the first effect; give it one tick before deciding the card is missing.
    const t = window.setTimeout(() => setLoaded(true), 150);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!loaded || customer) return;
    // A phone's home-screen app can have its own empty storage (iPhone does this),
    // so rebuild the card from the link instead of dropping the customer on a blank sign-up page.
    if (phone && nameFromLink) upsertCustomer(phone, nameFromLink);
    else router.replace("/high-five");
  }, [loaded, customer, phone, nameFromLink, router]);

  const punches = customer?.punches ?? 0;
  const ready = punches >= PUNCHES_REQUIRED;

  useEffect(() => {
    if (ready && !celebrated.current) {
      celebrated.current = true;
      const colors = [HF.yellow, HF.red, HF.blue, "#ffffff"];
      void confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors });
    }
    if (!ready) celebrated.current = false;
  }, [ready]);

  if (!customer) {
    return <p className="pt-24 text-center text-gray-500">Loading your card…</p>;
  }

  const left = PUNCHES_REQUIRED - punches;
  const first = customer.name.charAt(0).toUpperCase() + customer.name.slice(1);

  return (
    <main className="flex flex-col items-center px-5 pt-8 pb-32">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <p className="hf-display text-3xl" style={{ color: HF.ink }}>
            Hey {first}!
          </p>
          <p className="text-sm text-gray-500">{formatPhone(phone)}</p>
        </div>

        {ready ? (
          <div className="rounded-2xl p-4 text-center text-white space-y-1" style={{ background: HF.red }}>
            <p className="text-2xl font-bold">Your free coffee drink is ready!</p>
            <p className="text-sm opacity-90">Show this card at the counter to redeem</p>
          </div>
        ) : (
          <div className="rounded-2xl p-3 text-center" style={{ background: HF.yellow }}>
            <p className="text-base font-semibold italic" style={{ color: HF.ink }}>
              {left} more {left === 1 ? "stamp" : "stamps"} until your free coffee drink
            </p>
          </div>
        )}

        <HighFiveCard stamps={punches} total={PUNCHES_REQUIRED} />

        <div className="flex gap-3">
          <div className="flex-1 rounded-xl p-3 text-center bg-white">
            <p className="text-2xl font-bold" style={{ color: HF.ink }}>{punches}</p>
            <p className="text-xs text-gray-500">stamps</p>
          </div>
          <div className="flex-1 rounded-xl p-3 text-center bg-white">
            <p className="text-2xl font-bold" style={{ color: HF.ink }}>{customer.redeemed}</p>
            <p className="text-xs text-gray-500">free drinks earned</p>
          </div>
        </div>
        <p className="text-center text-xs text-gray-400">
          Last visit: {customer.lastVisit ?? "not yet"}
        </p>

        <DemoBadge />
        <button onClick={() => router.push("/high-five")} className="w-full text-sm text-gray-500 underline">
          ← Back
        </button>
      </div>
      {/* Demo-only bar. Stamps are added from the staff screen only, never from the customer's own card. */}
      <div
        className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-dashed bg-white/95 px-5 pt-3 backdrop-blur"
        style={{ borderColor: HF.ink, paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-sm items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: HF.red }}>
            Demo
          </span>
          <p className="flex-1 text-xs text-gray-500">
            {ready ? "Staff redeem your free drink at the counter." : "Staff add your stamp at the counter."}
          </p>
          <Link
            href="/high-five/staff"
            className="shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white"
            style={{ background: HF.ink }}
          >
            Staff screen
          </Link>
        </div>
      </div>
    </main>
  );
}

export function CardClient() {
  return (
    <Suspense fallback={<p className="pt-24 text-center text-gray-500">Loading…</p>}>
      <CardContent />
    </Suspense>
  );
}
