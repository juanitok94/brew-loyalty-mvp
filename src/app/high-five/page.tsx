"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge, HF } from "./_components/HighFiveCard";
import { Wordmark } from "./_components/Wordmark";
import { DemoBadge } from "./_components/DemoBadge";
import { formatPhone, upsertCustomer } from "./_lib/demo-store";
import { cardPath } from "./_lib/install-link";

const SHOPS = [
  { street: "190 Broadway", hours: "7-6" },
  { street: "13 Rankin", hours: "7-6" },
  { street: "2000 Riverside", hours: "7:30-5:30" },
];

export default function HighFiveSignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [terms, setTerms] = useState(false);
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 3) {
      setNameError("Please enter a name or nickname of at least 3 characters.");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setPhoneError("Please enter a 10-digit US phone number.");
      return;
    }
    upsertCustomer(digits, name.trim());
    router.push(cardPath(digits, name.trim()));
  }

  return (
    <main className="flex flex-col items-center px-6 py-10">
      <div className="w-full max-w-sm space-y-7">
        <div className="text-center space-y-3">
          <svg viewBox="0 0 120 120" className="mx-auto h-24 w-24" aria-hidden="true">
            <Badge cx={60} cy={60} r={54} />
          </svg>
          <Wordmark className="mx-auto w-64 h-auto" />
          <p className="text-base text-gray-700">Your stamp card, now on your phone</p>
        </div>

        <div className="rounded-2xl border-2 p-5 text-center space-y-1" style={{ background: HF.yellow, borderColor: HF.ink }}>
          <p className="hf-display text-2xl font-semibold uppercase leading-tight">
            Get stamped 16 times for a free coffee drink
          </p>
          <p className="text-sm font-medium">No app to download</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {SHOPS.map((s) => (
            <div key={s.street} className="rounded-xl bg-white px-1 py-2">
              <p className="text-sm font-bold uppercase leading-tight">{s.street}</p>
              <p className="text-xs text-gray-500">{s.hours}</p>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="hf-name" className="block text-sm font-medium">
              Your name or nickname
            </label>
            <input
              id="hf-name"
              type="text"
              placeholder="e.g. Sam (at least 3 letters)"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError("");
              }}
              className="w-full px-4 py-3 rounded-xl border-2 bg-white text-base outline-none"
              style={{ borderColor: nameError ? "#dc2626" : HF.ink }}
            />
            {nameError && <p className="text-sm text-red-600">{nameError}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hf-phone" className="block text-sm font-medium">
              Phone number
            </label>
            <input
              id="hf-phone"
              type="tel"
              inputMode="numeric"
              placeholder="(828) 555-0123"
              value={phone}
              onChange={(e) => {
                setPhone(formatPhone(e.target.value.replace(/\D/g, "").slice(0, 10)));
                setPhoneError("");
              }}
              className="w-full px-4 py-3 rounded-xl border-2 bg-white text-base outline-none"
              style={{ borderColor: phoneError ? "#dc2626" : HF.ink }}
            />
            {phoneError && <p className="text-sm text-red-600">{phoneError}</p>}
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
              style={{ accentColor: HF.red }}
            />
            <span className="text-sm text-gray-700">
              I agree to the stamp card terms. High Five only uses my number to keep track of my stamps.
            </span>
          </label>
          <button
            type="submit"
            disabled={!terms}
            className="hf-display w-full py-3.5 rounded-full text-lg font-semibold uppercase tracking-wide text-white transition-opacity disabled:opacity-50"
            style={{ background: HF.red }}
          >
            See my card
          </button>
        </form>

        <div className="space-y-3 pt-2">
          <DemoBadge />
          <p className="text-center text-xs">
            <Link href="/high-five/card?phone=8285551589" className="underline" style={{ color: HF.red }}>
              See a sample card
            </Link>
            <span className="mx-2 text-gray-400">·</span>
            <Link href="/high-five/staff" className="underline" style={{ color: HF.red }}>
              Staff screen
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
