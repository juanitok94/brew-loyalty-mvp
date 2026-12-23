"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { useShop } from "@/components/ShopProvider";
import type { CardView } from "@/lib/stamps";

function StampCircle({
  filled,
  index,
  glyph,
  numbered,
}: {
  filled: boolean;
  index: number;
  glyph: string;
  numbered: boolean;
}) {
  return (
    <div
      className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
        filled ? "stamp-pop" : ""
      }`}
      style={{
        background: filled ? "var(--stamp-filled)" : "var(--stamp-empty)",
        color: filled ? "#fff" : "var(--brown-light)",
        animationDelay: `${index * 60}ms`,
      }}
    >
      {filled ? glyph : numbered ? <span className="text-sm font-semibold">{index + 1}</span> : ""}
    </div>
  );
}

export default function CardPage() {
  const router = useRouter();
  const shop = useShop();
  const home = `/${shop.slug}`;
  const TOTAL = shop.stampsRequired;

  const [data, setData] = useState<CardView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const confettiFired = useRef(false);
  useEffect(() => {
    // Old links put the phone number in the URL. The card now comes from the sign-in cookie,
    // so hand any such number back to the sign-in form and keep it out of this page.
    const fromLink = new URLSearchParams(window.location.search).get("phone");
    if (fromLink) {
      router.replace(`${home}?phone=${encodeURIComponent(fromLink)}`);
      return;
    }

    let cancelled = false;

    const refreshCard = async () => {
      try {
        const response = await fetch(`/api/card?shop=${encodeURIComponent(shop.slug)}`, {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (!cancelled) router.replace(home);
          return;
        }
        if (!response.ok) throw new Error("Failed to load card");
        const payload = (await response.json()) as CardView;
        if (cancelled) return;
        setData(payload);
        setError("");
        setLoading(false);
      } catch {
        // Keep showing the last good card through a brief network blip.
        if (!cancelled) {
          setError("Could not load your card. Please try again.");
          setLoading(false);
        }
      }
    };

    void refreshCard();
    const intervalId = window.setInterval(() => {
      void refreshCard();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [router, shop.slug, home]);

  useEffect(() => {
    if (data && data.stamps >= TOTAL && !confettiFired.current) {
      confettiFired.current = true;
      void confetti({ particleCount: 160, spread: 80, origin: { y: 0.55 } });
      const t = setTimeout(
        () => void confetti({ particleCount: 60, spread: 100, origin: { y: 0.4 }, startVelocity: 20 }),
        600
      );
      return () => clearTimeout(t);
    }
  }, [data, TOTAL]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--brown-light)" }}>Loading your card...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-red-600">{error || "No data found."}</p>
        <button
          onClick={() => router.push(home)}
          className="text-sm underline"
          style={{ color: "var(--brown)" }}
        >
          Go back
        </button>
      </div>
    );
  }

  const isReady = data.stamps >= TOTAL;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <img
  src={shop.logoUrl}
  alt={shop.name}
  className="mx-auto w-20 h-20 object-contain mb-3"
/>
          <h1 className="text-2xl font-bold text-[var(--heading)]">
            {shop.cardTitle}
          </h1>
          <p className="text-sm" style={{ color: "var(--brown-light)" }}>
            Phone ending in {data.last4}
          </p>
        </div>

        {/* Reward Banner */}
        {isReady ? (
          <div
            className="rounded-2xl p-5 text-center space-y-2 celebrate"
            style={{ background: "var(--brown)", color: "#fff" }}
          >
            <div className="text-4xl">🎉</div>
            <p className="text-xl font-bold">Free drink ready!</p>
            <p className="text-sm opacity-90">Show this to your barista to redeem</p>
          </div>
        ) : (
          <div
            className="rounded-2xl p-4 text-center"
            style={{ background: "var(--cream)" }}
          >
            <p className="text-sm font-medium" style={{ color: "var(--brown-light)" }}>
              {data.name ? `Hey ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}, ` : ""}
              {TOTAL - data.stamps} more {TOTAL - data.stamps === 1 ? "coffee" : "coffees"} until your free drink
            </p>
          </div>
        )}

        {/* Stamp Grid */}
        <div
          className="rounded-2xl p-6"
          style={{ background: isReady ? "#FFF9F0" : "#fff", border: "1.5px solid var(--stamp-empty)" }}
        >
          <div className="grid grid-cols-3 gap-3 justify-items-center">
            {Array.from({ length: TOTAL }).map((_, i) => (
              <StampCircle
                key={i}
                filled={i < data.stamps}
                index={i}
                glyph={shop.stampGlyph}
                numbered={shop.numberedStamps}
              />
            ))}
          </div>
          <p className="text-center text-xs mt-4" style={{ color: "var(--brown-light)" }}>
            {data.stamps} / {TOTAL} stamps
          </p>
          <p className="text-center text-xs mt-2" style={{ color: "var(--brown-light)" }}>
            {shop.finePrint ?? shop.offerLine}
          </p>
        </div>

        {/* Stats */}
        <div className="flex gap-3">
          <div
            className="flex-1 rounded-xl p-3 text-center"
            style={{ background: "var(--cream)" }}
          >
            <p className="text-xl font-bold text-[var(--heading)]">
              {data.stamps}
            </p>
            <p className="text-xs" style={{ color: "var(--brown-light)" }}>
              current stamps
            </p>
          </div>
          <div
            className="flex-1 rounded-xl p-3 text-center"
            style={{ background: "var(--cream)" }}
          >
            <p className="text-xl font-bold text-[var(--heading)]">
              {data.redeemed}
            </p>
            <p className="text-xs" style={{ color: "var(--brown-light)" }}>
              free drinks earned
            </p>
          </div>
        </div>

        <p className="text-center text-xs" style={{ color: "var(--stamp-empty)" }}>
          {data.lastVisit ? `Last visit: ${data.lastVisit}` : "No stamps yet"}
        </p>

        <button
          onClick={() => router.push(home)}
          className="w-full text-sm underline"
          style={{ color: "var(--brown-light)" }}
        >
          ← Back
        </button>
      </div>
    </main>
  );
}
