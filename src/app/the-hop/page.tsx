"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HOP } from "./_components/HopCard";
import { HopLogo } from "./_components/HopLogo";
import { DemoBadge } from "./_components/DemoBadge";
import { formatPhone, upsertCustomer } from "./_lib/demo-store";
import { cardPath } from "./_lib/install-link";

export default function HopSignupPage() {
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
          <HopLogo className="w-56 h-auto" />
          <h1 className="hop-display text-4xl tracking-wide" style={{ color: HOP.ink }}>
            Ice Cream Club
          </h1>
          <p className="text-base text-gray-600">Your punch card, now on your phone</p>
          <p className="text-sm italic" style={{ color: HOP.script }}>
            Local unchained craft dairy &amp; vegan ice cream in WNC
          </p>
        </div>

        <div className="rounded-2xl p-5 text-center space-y-1" style={{ background: HOP.peach }}>
          <p className="text-2xl font-semibold italic" style={{ color: HOP.ink }}>
            FREE scoop after your 7th visit
          </p>
          <p className="text-sm font-medium italic" style={{ color: HOP.ink }}>
            1 punch per visit · No app to download
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="hop-name" className="block text-sm font-medium">
              Your name or nickname
            </label>
            <input
              id="hop-name"
              type="text"
              placeholder="e.g. Sam (at least 3 letters)"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError("");
              }}
              className="w-full px-4 py-3 rounded-xl border-2 bg-white text-base outline-none"
              style={{ borderColor: nameError ? "#dc2626" : HOP.mint }}
            />
            {nameError && <p className="text-sm text-red-600">{nameError}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="hop-phone" className="block text-sm font-medium">
              Phone number
            </label>
            <input
              id="hop-phone"
              type="tel"
              inputMode="numeric"
              placeholder="(828) 555-0123"
              value={phone}
              onChange={(e) => {
                setPhone(formatPhone(e.target.value.replace(/\D/g, "").slice(0, 10)));
                setPhoneError("");
              }}
              className="w-full px-4 py-3 rounded-xl border-2 bg-white text-base outline-none"
              style={{ borderColor: phoneError ? "#dc2626" : HOP.mint }}
            />
            {phoneError && <p className="text-sm text-red-600">{phoneError}</p>}
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
              style={{ accentColor: HOP.mintDark }}
            />
            <span className="text-sm text-gray-700">
              I agree to the Ice Cream Club terms. The Hop only uses my number to keep track of my punches.
            </span>
          </label>
          <button
            type="submit"
            disabled={!terms}
            className="w-full py-3.5 rounded-full text-lg font-semibold text-white tracking-wide transition-opacity disabled:opacity-50"
            style={{ background: HOP.mintDark }}
          >
            See My Card
          </button>
        </form>

        <div className="space-y-3 pt-2">
          <DemoBadge />
          <p className="text-center text-xs">
            <Link href="/the-hop/card?phone=8285551589" className="underline" style={{ color: HOP.script }}>
              See a sample card
            </Link>
            <span className="mx-2 text-gray-400">·</span>
            <Link href="/the-hop/staff" className="underline" style={{ color: HOP.script }}>
              Staff screen
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
