import type { ArenaResult, CornerSide } from "@/lib/arena/types";

export function ArenaPitch({
  result,
  cornerSide,
  playing,
}: {
  result: ArenaResult;
  cornerSide: CornerSide;
  playing: boolean;
}) {
  return (
    <div
      className="fs-arena-pitch"
      data-result={result}
      data-corner={cornerSide}
      data-play={playing ? "1" : "0"}
      aria-hidden
    >
      <svg viewBox="0 0 120 78" className="fs-arena-scene">
        <rect x="8" y="6" width="104" height="66" fill="none" stroke="rgba(239,230,216,0.35)" strokeWidth="0.6" />
        <rect x="78" y="18" width="34" height="42" fill="none" stroke="rgba(239,230,216,0.45)" strokeWidth="0.6" />
        <rect x="96" y="28" width="16" height="22" fill="none" stroke="rgba(239,230,216,0.45)" strokeWidth="0.6" />
        <path d="M104 31 v16" stroke="rgba(239,230,216,0.8)" strokeWidth="1.4" />
        <circle cx="108" cy="10" r="1.4" fill="var(--beige)" />
        <circle cx="86" cy="24" r="1.7" fill="rgba(239,230,216,0.75)" />
        <circle cx="86" cy="39" r="1.7" fill="rgba(239,230,216,0.75)" />
        <circle cx="86" cy="54" r="1.7" fill="rgba(239,230,216,0.75)" />
      </svg>
      <span className="fs-arena-keeper-dot" />
      <span className="fs-arena-ball" />
    </div>
  );
}
