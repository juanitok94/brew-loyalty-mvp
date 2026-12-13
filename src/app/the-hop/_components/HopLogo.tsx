"use client";

import { useState } from "react";
import { HOP } from "./HopCard";

// The Hop's own logo, loaded from their website. If it can't load,
// fall back to a text wordmark so the page never shows a broken image.
const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/606e69251cef9c796f2169b7/9f45f1c6-4ebe-42fc-b489-0a69bbc3607f/The-Hop-Ice-Cream-Logo.png?format=750w";

export function HopLogo({ className = "" }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`text-center ${className}`}>
        <p className="hop-display text-5xl tracking-wide" style={{ color: HOP.ink }}>
          THE HOP
        </p>
        <p className="hop-script text-2xl" style={{ color: HOP.script }}>
          Handcrafted Ice Cream
        </p>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={LOGO_URL}
      alt="The Hop Handcrafted Ice Cream"
      className={`mx-auto object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
