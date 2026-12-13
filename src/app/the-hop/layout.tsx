import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "The Hop Ice Cream Club",
  description: "The Hop's Ice Cream Club punch card, on your phone. 1 punch per visit, FREE scoop after your 7th visit.",
  manifest: "/the-hop/manifest.json",
  icons: { icon: "/the-hop/icon-192.png", apple: "/the-hop/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "The Hop" },
  openGraph: {
    title: "The Hop Ice Cream Club",
    description: "1 punch per visit. FREE scoop after your 7th visit.",
    images: ["/the-hop/icon-512.png"],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#72C9AC",
};

const css = `
.hop-root { background: #FFF8EF; color: #24292E; font-family: 'Fira Sans Condensed', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
.hop-display { font-family: 'Patrick Hand SC', 'Comic Sans MS', cursive; }
.hop-script { font-family: 'Yellowtail', 'Brush Script MT', cursive; }
@keyframes hop-punch-in { 0% { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.18); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
.hop-punch { animation: hop-punch-in 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
@keyframes hop-glow { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.12); } }
.hop-ready { animation: hop-glow 1.2s ease-in-out infinite; }
`;

export default function HopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Fira+Sans+Condensed:ital,wght@0,400;0,500;0,600;0,700;1,600&family=Patrick+Hand+SC&family=Yellowtail&display=swap"
        precedence="default"
      />
      <style>{css}</style>
      <div className="hop-root min-h-screen">{children}</div>
    </>
  );
}
