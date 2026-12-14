import { HF } from "./HighFiveCard";

// "HIGH FIVE" in yellow with a black outline, as printed on the shop's card.
// Drawn as text (Oswald, a close match), not their real logo file.
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 84" className={className} role="img" aria-label="High Five">
      <text
        x="160"
        y="70"
        textAnchor="middle"
        fontFamily="'Oswald', 'Arial Narrow', sans-serif"
        fontWeight={700}
        fontSize="76"
        letterSpacing="2"
        fill={HF.yellow}
        stroke={HF.ink}
        strokeWidth={3}
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        HIGH FIVE
      </text>
    </svg>
  );
}
