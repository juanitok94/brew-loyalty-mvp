import type { NextConfig } from "next";

const allowedOrigins = process.env.ALLOWED_ORIGINS ?? "https://wavl-guide.vercel.app";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@lancedb/lancedb"],
  async redirects() {
    // Pre-multi-tenant Odds URLs (printed QR codes, bookmarks). Query strings carry over automatically.
    return [
      { source: "/", destination: "/odds-cafe", permanent: false },
      { source: "/admin", destination: "/odds-cafe/admin", permanent: false },
      { source: "/admin/customer", destination: "/odds-cafe/admin/customer", permanent: false },
      { source: "/card", destination: "/odds-cafe/card", permanent: false },
      { source: "/qr", destination: "/odds-cafe/qr", permanent: false },
      { source: "/terms", destination: "/odds-cafe/terms", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/api/passport/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: allowedOrigins },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type" },
        ],
      },
    ];
  },
};

export default nextConfig;
