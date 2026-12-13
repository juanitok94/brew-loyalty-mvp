"use client";

// Digital twin of The Hop's paper "Ice Cream Club" punch card.
// Layout, wording and colors follow the printed card; the cone is redrawn as SVG.

export const HOP = {
  mint: "#72C9AC",
  mintDark: "#3F9C80",
  peach: "#F4CC9A",
  scoop: "#F6CD98",
  navy: "#46667F",
  ink: "#24292E",
  script: "#2E5C6E",
  cone: "#8E5D33",
  white: "#FFFFFF",
  cream: "#FFF8EF",
};

const W = 350;
const H = 600;

function scallopPath(cx: number, cy: number, r: number, bumps = 11) {
  const pts: string[] = [];
  const steps = 132;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rr = r * (0.93 + 0.07 * Math.cos(bumps * t));
    pts.push(`${(cx + rr * Math.sin(t)).toFixed(2)},${(cy - rr * Math.cos(t)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

type SpotProps = {
  cx: number;
  cy: number;
  label: string;
  punched: boolean;
  onPeach: boolean;
  index: number;
};

function Spot({ cx, cy, label, punched, onPeach, index }: SpotProps) {
  const r = 28;
  const baseFill = onPeach ? HOP.white : HOP.mint;
  const textFill = onPeach ? HOP.mint : HOP.white;
  return (
    <g>
      <path d={scallopPath(cx, cy, r)} fill={baseFill} />
      {!punched && (
        <text
          x={cx}
          y={cy + 11}
          textAnchor="middle"
          fontSize="31"
          fontFamily="'Fira Sans Condensed', 'Arial Narrow', sans-serif"
          fontWeight={500}
          fill={textFill}
        >
          {label}
        </text>
      )}
      {punched && (
        <g className="hop-punch" style={{ transformOrigin: `${cx}px ${cy}px`, animationDelay: `${index * 50}ms` }}>
          <path d={scallopPath(cx, cy, r)} fill={HOP.navy} />
          <path
            d={`M${cx - 10},${cy + 1} L${cx - 3},${cy + 9} L${cx + 12},${cy - 9}`}
            fill="none"
            stroke={HOP.white}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

function FreeSpot({ cx, cy, ready }: { cx: number; cy: number; ready: boolean }) {
  const r = 28;
  return (
    <g className={ready ? "hop-ready" : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <path d={scallopPath(cx, cy, r)} fill={ready ? HOP.mintDark : HOP.white} />
      <text
        x={cx}
        y={cy - 1}
        textAnchor="middle"
        fontSize="17"
        letterSpacing="1"
        fontFamily="'Fira Sans Condensed', 'Arial Narrow', sans-serif"
        fontWeight={600}
        fill={ready ? HOP.white : HOP.mint}
      >
        FREE
      </text>
      <text
        x={cx}
        y={cy + 14}
        textAnchor="middle"
        fontSize="11"
        letterSpacing="1"
        fontFamily="'Fira Sans Condensed', 'Arial Narrow', sans-serif"
        fontWeight={600}
        fill={ready ? HOP.white : HOP.mint}
      >
        SCOOP
      </text>
    </g>
  );
}

/** The smiling two-scoop cone, drawn in a 200 x 300 box. */
export function Cone({ transform }: { transform?: string }) {
  const stroke = HOP.ink;
  const lattice: React.ReactNode[] = [];
  for (let k = -6; k <= 6; k++) {
    const x = 100 + k * 26;
    lattice.push(<line key={`a${k}`} x1={x - 70} y1={160} x2={x + 70} y2={300} />);
    lattice.push(<line key={`b${k}`} x1={x + 70} y1={160} x2={x - 70} y2={300} />);
  }
  return (
    <g transform={transform} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <clipPath id="hop-cone-clip">
          <polygon points="60,178 140,178 100,296" />
        </clipPath>
      </defs>
      {/* cone */}
      <polygon points="60,178 140,178 100,296" fill={HOP.cone} />
      <g clipPath="url(#hop-cone-clip)" stroke={stroke} strokeWidth={4.5}>
        {lattice}
      </g>
      <polygon points="60,178 140,178 100,296" fill="none" stroke={stroke} strokeWidth={5} />
      {/* navy scoop with drips */}
      <path
        d="M47,160 C44,122 156,122 153,160 L153,170 Q150,196 138,184 Q131,201 119,187 Q110,204 100,189 Q90,204 81,187 Q69,201 62,184 Q50,196 47,170 Z"
        fill={HOP.navy}
        stroke={stroke}
        strokeWidth={5}
      />
      {/* peach scoop with wavy edge */}
      <path
        d="M43,118 A58,58 0 0 1 157,118 L157,126 Q153,146 141,135 Q133,151 122,138 Q112,153 102,139 Q92,153 83,138 Q73,151 63,136 Q52,148 43,127 Z"
        fill={HOP.scoop}
        stroke={stroke}
        strokeWidth={5}
      />
      {/* happy face */}
      <g fill="none" stroke={stroke} strokeWidth={4}>
        <path d="M76,90 Q83,82 90,90" />
        <path d="M110,90 Q117,82 124,90" />
        <path d="M91,104 Q100,114 109,104" />
      </g>
    </g>
  );
}

export function HopCard({ punches, total = 7 }: { punches: number; total?: number }) {
  const ready = punches >= total;
  const top = [59, 137, 214, 291];
  const bottom = [59, 137, 214];
  const textFont = "'Fira Sans Condensed', 'Arial Narrow', sans-serif";
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto drop-shadow-xl"
      role="img"
      aria-label={`The Hop Ice Cream Club card, ${punches} of ${total} punches`}
    >
      <defs>
        <clipPath id="hop-card-clip">
          <rect x="0" y="0" width={W} height={H} rx="18" />
        </clipPath>
        <path id="hop-arc" d="M38,176 Q175,62 312,176" />
      </defs>
      <g clipPath="url(#hop-card-clip)">
        <rect x="0" y="0" width={W} height={H} fill={HOP.white} />
        <rect x="0" y="338" width={W} height={H - 338} fill={HOP.peach} />
      </g>

      {top.map((x, i) => (
        <Spot key={i} cx={x} cy={52} label={`${i + 1}`} punched={punches > i} onPeach={false} index={i} />
      ))}

      <text
        fontSize="33"
        letterSpacing="3"
        fontFamily="'Patrick Hand SC', 'Comic Sans MS', cursive"
        fill={HOP.ink}
      >
        <textPath href="#hop-arc" startOffset="50%" textAnchor="middle">
          ICE CREAM CLUB
        </textPath>
      </text>

      {/* script "The" and "Hop" with underline swashes */}
      <g fill={HOP.script} fontFamily="'Yellowtail', 'Brush Script MT', cursive" fontSize="44">
        <text x="62" y="262" textAnchor="middle">The</text>
        <text x="292" y="268" textAnchor="middle">Hop</text>
      </g>
      <g fill="none" stroke={HOP.script} strokeWidth="2.6" strokeLinecap="round">
        <path d="M28,276 Q60,268 98,272" />
        <path d="M262,281 Q292,274 326,276" />
      </g>

      <Cone transform="translate(51,112) scale(1.24)" />

      {/* rules, as printed */}
      <g fontFamily={textFont} fontStyle="italic" fontWeight={600} fill={HOP.ink} textAnchor="middle">
        <text x="76" y="402" fontSize="20">*</text>
        <text x="76" y="428" fontSize="19">FREE scoop</text>
        <text x="76" y="452" fontSize="19">after 7th visit</text>
        <text x="76" y="478" fontSize="20">*</text>
        <text x="282" y="402" fontSize="20">*</text>
        <text x="282" y="428" fontSize="19">1 punch</text>
        <text x="282" y="452" fontSize="19">per visit</text>
        <text x="282" y="478" fontSize="20">*</text>
      </g>

      {bottom.map((x, i) => (
        <Spot
          key={i}
          cx={x}
          cy={548}
          label={`${i + 5}`}
          punched={punches > i + 4}
          onPeach
          index={i + 4}
        />
      ))}
      <FreeSpot cx={291} cy={548} ready={ready} />
    </svg>
  );
}
