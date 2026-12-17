// Shared by the card page (server metadata + client) and the per-card manifest route.
// Kept free of "use client" so server code can import it.

/** A US phone as 10 digits, or "" if the value isn't one. */
export function cleanPhone(value: string | null | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits.length === 10 ? digits : "";
}

/** A display name safe to echo back: letters, numbers, spaces and a little punctuation, max 30 chars. */
export function cleanName(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/[^\p{L}\p{N} .'-]/gu, "")
    .trim()
    .slice(0, 30);
}

/** The card URL for one customer. The name rides along so the card can be rebuilt where storage is empty. */
export function cardPath(phone: string, name?: string): string {
  const q = new URLSearchParams({ phone });
  const n = cleanName(name);
  if (n) q.set("name", n);
  return `/high-five/card?${q.toString()}`;
}
