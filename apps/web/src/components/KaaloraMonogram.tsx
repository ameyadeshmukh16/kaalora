/**
 * Circular rising-sun-over-meridian monogram for KAALORA.
 */
export function KaaloraMonogram({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="19" fill="var(--k-accent)" />
      {/* Horizon line */}
      <line
        x1="8"
        y1="25"
        x2="32"
        y2="25"
        stroke="var(--k-accent-contrast)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Rising solar arc */}
      <path d="M 11.5 25 A 8.5 8.5 0 0 1 28.5 25 Z" fill="var(--k-pop)" />
      {/* Soft meridian rays */}
      <line
        x1="20"
        y1="7"
        x2="20"
        y2="11.5"
        stroke="var(--k-accent-contrast)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="11"
        y1="12.5"
        x2="14"
        y2="15.5"
        stroke="var(--k-accent-contrast)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="29"
        y1="12.5"
        x2="26"
        y2="15.5"
        stroke="var(--k-accent-contrast)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Bottom tick vernier */}
      <line
        x1="13"
        y1="30"
        x2="27"
        y2="30"
        stroke="var(--k-accent-contrast)"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}
