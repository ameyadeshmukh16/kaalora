interface TithiPhaseDiscProps {
  /** 1-based Tithi index in 1..30 (1..15 Shukla waxing, 16..30 Krishna waning). */
  tithiIndex: number;
  size?: number;
}

/**
 * Decorative icon only, keyed to the tithi index (1..30); it is not a lunar-phase value and is
 * never labelled as one (AI Studio review item 4). A real illumination would come from the engine.
 * Pure SVG visual — computes zero astronomy.
 */
export function TithiPhaseDisc({ tithiIndex, size = 34 }: TithiPhaseDiscProps) {
  const idx = Math.max(1, Math.min(30, tithiIndex));
  const isWaxing = idx <= 15;
  // Approximate illumination fraction from tithi cycle index for visual affordance
  const phase = idx === 15 ? 1 : idx === 30 ? 0 : isWaxing ? idx / 15 : (30 - idx) / 15;

  const r = 13;
  const cx = 16;
  const cy = 16;
  const rx = Math.abs(Math.cos(phase * Math.PI)) * r;

  // Draw lit hemisphere + inner ellipse terminator
  const litPath =
    phase >= 0.98
      ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`
      : phase <= 0.02
        ? ""
        : (() => {
            const sweepOuter = isWaxing ? 1 : 0;
            const sweepInner = phase > 0.5 ? (isWaxing ? 0 : 1) : isWaxing ? 1 : 0;
            return `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`;
          })();

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="var(--k-paper-soft)"
        stroke="var(--k-rule-strong)"
        strokeWidth="1.2"
      />
      {litPath && <path d={litPath} fill="var(--k-gold)" opacity="0.92" />}
    </svg>
  );
}
