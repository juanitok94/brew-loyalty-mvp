"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HF } from "../_components/HighFiveCard";
import { Wordmark } from "../_components/Wordmark";
import { DemoBadge } from "../_components/DemoBadge";
import {
  PUNCHES_REQUIRED,
  addPunch,
  formatPhone,
  redeem,
  removePunch,
  resetDemo,
  useDemoStore,
} from "../_lib/demo-store";

function Dots({ punches }: { punches: number }) {
  return (
    <div className="mx-auto flex max-w-[15rem] flex-wrap justify-center gap-1.5">
      {Array.from({ length: PUNCHES_REQUIRED }).map((_, i) => (
        <span
          key={i}
          className="h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-semibold"
          style={{
            background: i < punches ? HF.red : HF.yellow,
            color: i < punches ? HF.white : HF.ink,
            border: `2px solid ${HF.ink}`,
          }}
        >
          {i < punches ? "✓" : i + 1}
        </span>
      ))}
      <span
        className="h-6 px-2 rounded-full flex items-center text-[10px] font-bold"
        style={{
          background: punches >= PUNCHES_REQUIRED ? HF.red : HF.white,
          color: punches >= PUNCHES_REQUIRED ? HF.white : HF.red,
          border: `2px solid ${HF.red}`,
        }}
      >
        FREE
      </span>
    </div>
  );
}

export default function HighFiveStaffPage() {
  const store = useDemoStore();
  const [last4, setLast4] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const matches = useMemo(
    () => (last4.length === 4 ? Object.values(store).filter((c) => c.phone.endsWith(last4)) : []),
    [store, last4],
  );
  const selected = picked ? store[picked] : matches.length === 1 ? matches[0] : undefined;
  const total = Object.keys(store).length;

  return (
    <main className="flex flex-col items-center px-5 py-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <Wordmark className="mx-auto w-52 h-auto" />
          <h1 className="hf-display text-2xl uppercase tracking-wide" style={{ color: HF.ink }}>Stamp card · Staff</h1>
        </div>

        <div className="space-y-2">
          <label htmlFor="last4" className="block text-sm font-medium text-center">
            Customer&apos;s last 4 phone digits
          </label>
          <input
            id="last4"
            inputMode="numeric"
            autoComplete="off"
            value={last4}
            onChange={(e) => {
              setLast4(e.target.value.replace(/\D/g, "").slice(0, 4));
              setPicked(null);
            }}
            placeholder="0123"
            className="w-full text-center text-4xl tracking-[0.5em] py-3 rounded-2xl border-2 bg-white outline-none"
            style={{ borderColor: HF.ink }}
          />
          {total === 0 && (
            <p className="text-center text-xs text-gray-500">
              No demo cards yet.{" "}
              <Link href="/high-five" className="underline" style={{ color: HF.red }}>
                Sign up a customer first
              </Link>
              .
            </p>
          )}
        </div>

        {last4.length === 4 && matches.length === 0 && (
          <p className="text-center text-sm text-gray-600">No card ends in {last4}.</p>
        )}

        {matches.length > 1 && !picked && (
          <div className="space-y-2">
            <p className="text-center text-sm text-gray-600">More than one card ends in {last4}. Pick one:</p>
            {matches.map((c) => (
              <button
                key={c.phone}
                onClick={() => setPicked(c.phone)}
                className="w-full rounded-xl bg-white p-3 text-left"
              >
                <span className="font-semibold">{c.name}</span>
                <span className="text-gray-500"> · ends in {c.phone.slice(-4)}</span>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="rounded-2xl bg-white p-5 space-y-4 shadow-sm">
            <div className="text-center">
              <p className="text-2xl font-bold">{selected.name}</p>
              <p className="text-sm text-gray-500">ends in {selected.phone.slice(-4)}</p>
            </div>
            <Dots punches={selected.punches} />
            <p className="text-center text-sm text-gray-600">
              {selected.punches >= PUNCHES_REQUIRED
                ? "Free drink earned"
                : `${selected.punches} of ${PUNCHES_REQUIRED} stamps`}
              {selected.redeemed > 0 && ` · ${selected.redeemed} redeemed`}
            </p>
            {selected.punches >= PUNCHES_REQUIRED ? (
              <button
                onClick={() => redeem(selected.phone)}
                className="w-full py-4 rounded-full text-lg font-semibold text-white"
                style={{ background: HF.red }}
              >
                Redeem free drink
              </button>
            ) : (
              <button
                onClick={() => addPunch(selected.phone)}
                className="w-full py-4 rounded-full text-lg font-semibold text-white"
                style={{ background: HF.ink }}
              >
                Add stamp
              </button>
            )}
            <button
              onClick={() => removePunch(selected.phone)}
              disabled={selected.punches === 0}
              className="w-full text-sm text-gray-500 underline disabled:opacity-40"
            >
              Remove a stamp (fix a mistake)
            </button>
            <p className="text-center text-xs text-gray-400">
              Paper card carry-over: tap Add stamp once for each stamp on their paper card.
            </p>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <p className="text-center text-xs text-gray-500">
            In the live version, staff sign in once by scanning a QR code at the counter.
          </p>
          <DemoBadge />
          <div className="flex justify-center gap-5 text-xs">
            <Link href="/high-five" className="underline" style={{ color: HF.red }}>
              Customer sign-up
            </Link>
            {total > 0 && (
              <button
                onClick={() => {
                  if (window.confirm("Clear the demo cards on this phone? The sample card for John comes back at 6 stamps.")) {
                    resetDemo();
                    setLast4("");
                    setPicked(null);
                  }
                }}
                className="underline text-gray-500"
              >
                Reset demo
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
