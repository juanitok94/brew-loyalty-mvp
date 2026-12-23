import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
    // Same-origin referrer keeps the barista ?token= from leaking to other sites.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
