"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import confetti from "canvas-confetti";
import { HOP, HopCard } from "../_components/HopCard";
import { DemoBadge } from "../_components/DemoBadge";
import { PUNCHES_REQUIRED, addPunch, formatPhone, redeem, useDemoStore } from "../_lib/demo-store";

function CardContent() {
  const router = useRouter();
  const params = useSearchParams();
  const phone = (params.get("phone") ?? "").replace(/\D/g, "");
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
    if (loaded && !customer) router.replace("/the-hop");
  }, [loaded, customer, router]);

  const punches = customer?.punches ?? 0;
  const ready = punches >= PUNCHES_REQUIRED;

  useEffect(() => {
    if (ready && !celebrated.current) {
      celebrated.current = true;
      const colors = [HOP.mint, HOP.peach, HOP.navy, "#ffffff"];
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
    <main className="flex flex-col items-center px-5 py-8">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <p className="hop-display text-3xl" style={{ color: HOP.ink }}>
            Hey {first}!
          </p>
          <p className="text-sm text-gray-500">{formatPhone(phone)}</p>
        </div>

        {ready ? (
          <div className="rounded-2xl p-4 text-center text-white space-y-1" style={{ background: HOP.mintDark }}>
            <p className="text-2xl font-bold">Your FREE scoop is ready!</p>
            <p className="text-sm opacity-90">Show this card at the counter to redeem</p>
          </div>
        ) : (
          <div className="rounded-2xl p-3 text-center" style={{ background: HOP.peach }}>
            <p className="text-base font-semibold italic" style={{ color: HOP.ink }}>
              {left} more {left === 1 ? "visit" : "visits"} until your FREE scoop
            </p>
          </div>
        )}

        <HopCard punches={punches} total={PUNCHES_REQUIRED} />

        <div className="flex gap-3">
          <div className="flex-1 rounded-xl p-3 text-center bg-white">
            <p className="text-2xl font-bold" style={{ color: HOP.navy }}>{punches}</p>
            <p className="text-xs text-gray-500">punches</p>
          </div>
          <div className="flex-1 rounded-xl p-3 text-center bg-white">
            <p className="text-2xl font-bold" style={{ color: HOP.navy }}>{customer.redeemed}</p>
            <p className="text-xs text-gray-500">free scoops earned</p>
          </div>
        </div>
        <p className="text-center text-xs text-gray-400">
          Last visit: {customer.lastVisit ?? "not yet"}
        </p>

        {/* Demo-only controls, so the punch flow can be shown on one phone */}
        <div className="rounded-2xl border-2 border-dashed p-4 space-y-3" style={{ borderColor: HOP.mint }}>
          <p className="text-center text-xs font-semibold uppercase tracking-widest" style={{ color: HOP.mintDark }}>
            Demo
          </p>
          {ready ? (
            <button
              onClick={() => redeem(phone)}
              className="w-full py-3 rounded-full font-semibold text-white"
              style={{ background: HOP.navy }}
            >
              Redeem the free scoop
            </button>
          ) : (
            <button
              onClick={() => addPunch(phone)}
              className="w-full py-3 rounded-full font-semibold text-white"
              style={{ background: HOP.navy }}
            >
              Add a visit (staff punch)
            </button>
          )}
          <Link
            href="/the-hop/staff"
            className="block text-center text-sm underline"
            style={{ color: HOP.script }}
          >
            Open the staff screen
          </Link>
        </div>

        <DemoBadge />
        <button onClick={() => router.push("/the-hop")} className="w-full text-sm text-gray-500 underline">
          ← Back
        </button>
      </div>
    </main>
  );
}

export default function HopCardPage() {
  return (
    <Suspense fallback={<p className="pt-24 text-center text-gray-500">Loading…</p>}>
      <CardContent />
    </Suspense>
  );
}
