import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "High Five Coffee stamp card",
  description: "High Five's stamp card, on your phone. Get stamped 16 times for a free coffee drink.",
  manifest: "/high-five/manifest.json",
  icons: { icon: "/high-five/icon-192.png", apple: "/high-five/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "High Five" },
  openGraph: {
    title: "High Five Coffee stamp card",
    description: "Get stamped 16 times for a free coffee drink.",
    images: ["/high-five/icon-512.png"],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#F8B54C",
};

const css = `
.hf-root { background: #F4EFE6; color: #141414; font-family: 'Roboto Condensed', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
.hf-display { font-family: 'Oswald', 'Arial Narrow', sans-serif; }
@keyframes hf-stamp-in { 0% { transform: scale(1.6) rotate(-20deg); opacity: 0; } 70% { transform: scale(0.92) rotate(4deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
.hf-stamp { animation: hf-stamp-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes hf-glow { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
.hf-ready { animation: hf-glow 1.2s ease-in-out infinite; }
`;

export default function HighFiveLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Roboto+Condensed:wght@400;500;600;700&display=swap"
        precedence="default"
      />
      <style>{css}</style>
      <div className="hf-root min-h-screen">{children}</div>
    </>
  );
}
