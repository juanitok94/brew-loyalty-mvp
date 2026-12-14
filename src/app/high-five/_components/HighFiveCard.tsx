"use client";

// Digital twin of High Five Coffee's paper stamp card:
// "GET STAMPED 16 TIMES FOR A FREE COFFEE DRINK".
// The printed card is a tall business card with a striped yellow strip, a red
// starburst badge, a blue grid patch and two columns of eight yellow dots.
// On a phone it reads better turned sideways, so the strip becomes a top band
// and the 16 dots sit in a 4 x 4 grid. Colors are matched from a photo of the card.

export const HF = {
  yellow: "#F8B54C",
  yellowDark: "#E59A1F",
  cream: "#F4EFE6",
  paper: "#FBF8F2",
  red: "#E0313A",
  blue: "#6DBDEB",
  ink: "#141414",
  stamp: "#E0313A",
  white: "#FFFFFF",
};

const W = 350;
const H = 560;
const BAND = 150;

/** Jagged starburst outline, like the red badge on the card. */
export function starPath(cx: number, cy: number, r: number, points = 22) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const t = (i / (points * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.88;
    pts.push(`${(cx + rr * Math.sin(t)).toFixed(2)},${(cy - rr * Math.cos(t)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

/** The red "HIGH FIVE" starburst badge, drawn around (cx, cy). */
export function Badge({ cx, cy, r = 46 }: { cx: number; cy: number; r?: number }) {
  const font = "'Oswald', 'Arial Narrow', sans-serif";
  const s = r / 46;
  return (
    <g>
      <path d={starPath(cx, cy, r)} fill={HF.cream} stroke={HF.red} strokeWidth={3 * s} strokeLinejoin="miter" />
      <g fill={HF.red} fontFamily={font} fontWeight={500} fontSize={15 * s} textAnchor="middle" letterSpacing={6 * s}>
        <text x={cx + 3 * s} y={cy - 4 * s}>HIGH</text>
        <text x={cx + 3 * s} y={cy + 16 * s}>FIVE</text>
      </g>
    </g>
  );
}

function Dot({ cx, cy, stamped, index }: { cx: number; cy: number; stamped: boolean; index: number }) {
  const r = 26;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={HF.yellow} stroke={HF.ink} strokeWidth={3} />
      {stamped && (
        <g className="hf-stamp" style={{ transformOrigin: `${cx}px ${cy}px`, animationDelay: `${Math.min(index, 5) * 30}ms` }}>
          <circle cx={cx} cy={cy} r={r - 5} fill="none" stroke={HF.stamp} strokeWidth={3} strokeDasharray="5 3" />
          <path d={starPath(cx, cy, 15, 10)} fill={HF.stamp} />
          <path
            d={`M${cx - 7},${cy} L${cx - 2},${cy + 6} L${cx + 8},${cy - 6}`}
            fill="none"
            stroke={HF.white}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

export function HighFiveCard({ stamps, total = 16 }: { stamps: number; total?: number }) {
  const ready = stamps >= total;
  const cols = [62, 137, 213, 288];
  const rows = [292, 360, 428, 496];
  const stripes: React.ReactNode[] = [];
  for (let k = -12; k < 20; k++) {
    const x = k * 34;
    stripes.push(<polygon key={k} points={`${x},0 ${x + 17},0 ${x + 17 + BAND},${BAND} ${x + BAND},${BAND}`} />);
  }
  const grid: React.ReactNode[] = [];
  for (let i = 0; i <= 5; i++) {
    grid.push(<line key={`v${i}`} x1={250 + i * 20} y1={0} x2={250 + i * 20} y2={BAND} />);
  }
  for (let j = 0; j <= 7; j++) {
    grid.push(<line key={`h${j}`} x1={250} y1={j * 20} x2={W} y2={j * 20} />);
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto drop-shadow-xl"
      role="img"
      aria-label={`High Five stamp card, ${stamps} of ${total} stamps`}
    >
      <defs>
        <clipPath id="hf-card-clip">
          <rect x="0" y="0" width={W} height={H} rx="16" />
        </clipPath>
        <clipPath id="hf-stripe-clip">
          <rect x="0" y="0" width="250" height={BAND} />
        </clipPath>
      </defs>
      <g clipPath="url(#hf-card-clip)">
        <rect x="0" y="0" width={W} height={H} fill={HF.paper} />
        {/* striped band and blue grid patch, as on the card's left edge */}
        <rect x="0" y="0" width="250" height={BAND} fill={HF.cream} />
        <g clipPath="url(#hf-stripe-clip)" fill={HF.yellow}>
          {stripes}
        </g>
        <rect x="250" y="0" width={W - 250} height={BAND} fill={HF.paper} />
        <g stroke={HF.blue} strokeWidth={1.6}>{grid}</g>
        <line x1="0" y1={BAND} x2={W} y2={BAND} stroke={HF.ink} strokeWidth={3} />
      </g>

      <Badge cx={150} cy={75} r={52} />

      {/* the card's wording */}
      <g fontFamily="'Oswald', 'Arial Narrow', sans-serif" fontWeight={600} fill={HF.ink} textAnchor="middle">
        <text x={W / 2} y={200} fontSize="25" letterSpacing="0.5">GET STAMPED 16 TIMES</text>
        <text x={W / 2} y={232} fontSize="25" letterSpacing="0.5">FOR A FREE COFFEE DRINK</text>
      </g>

      {rows.map((cy, r) =>
        cols.map((cx, c) => {
          const i = r * 4 + c;
          return <Dot key={i} cx={cx} cy={cy} stamped={stamps > i} index={i} />;
        }),
      )}

      {ready && (
        <g className="hf-ready" style={{ transformOrigin: `${W / 2}px 394px` }}>
          <path d={starPath(W / 2, 394, 92, 26)} fill={HF.red} stroke={HF.ink} strokeWidth={3} />
          <g fontFamily="'Oswald', 'Arial Narrow', sans-serif" fontWeight={700} fill={HF.white} textAnchor="middle">
            <text x={W / 2} y={384} fontSize="34">FREE</text>
            <text x={W / 2} y={418} fontSize="22">COFFEE DRINK</text>
          </g>
        </g>
      )}
    </svg>
  );
}
