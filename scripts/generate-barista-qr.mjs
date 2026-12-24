// Usage: npm run generate:qr -- <shop-slug> [token] [--base=https://preview-url.vercel.app]
// No token → a random one is generated. Prints the shop_admins INSERT to run in Supabase.
import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import QRCode from "qrcode";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env.local") });

const args = process.argv.slice(2);
const baseArg = args.find((a) => a.startsWith("--base="));
const [slug, tokenArg] = args.filter((a) => !a.startsWith("--"));

if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error("Usage: npm run generate:qr -- <shop-slug> [token] [--base=<url>]");
  process.exit(1);
}

const base = (baseArg?.slice(7) ?? process.env.QR_BASE_URL ?? "https://brew-loyalty-mvp.vercel.app").replace(/\/$/, "");
const generated = !tokenArg;
const token = tokenArg ?? randomBytes(18).toString("base64url");

const url = `${base}/${slug}/admin?token=${encodeURIComponent(token)}`;
const outPath = resolve(__dirname, `barista-qr-${slug}.png`);

await QRCode.toFile(outPath, url, { width: 400, margin: 2 });

console.log(`QR code saved to scripts/barista-qr-${slug}.png`);
console.log("URL:", url);
if (generated) console.log("Generated token (store it somewhere safe):", token);

const hash = await bcrypt.hash(token, 10);
console.log("\nRun in Supabase SQL Editor to authorize this token:\n");
console.log(
  `INSERT INTO shop_admins (shop_id, username, password_hash)\n` +
    `SELECT id, 'barista', '${hash}' FROM shops WHERE slug = '${slug}';`,
);
