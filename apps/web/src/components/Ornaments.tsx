/**
 * Mandir gold ornaments (design option A2, chosen by the primary user): toran, side vines, a
 * temple arch with a kalash and a pair of peacocks, kairi corners, a diya, a lotus, and a
 * lotus-and-kalash border. Drawn here as SVG (no image files), all decorative and hidden from
 * screen readers. <MotifDefs/> is rendered once; the rest reference its symbols and patterns.
 */
import type { ReactNode } from "react";

/** The ornament palette; the same values as the colour tokens in index.css. */
const C = {
  red: "#A3161A",
  gold: "#C9971C",
  goldPale: "#E2CC93",
  green: "#2F6B3A",
  vein: "#9CC29A",
  marigold: "#E8A317",
  marigoldCore: "#C0640E",
  blue: "#1E5BA8",
  coconut: "#8A5A2B",
  brown: "#7A5600",
  white: "#FFFFFF",
} as const;

export function MotifDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <symbol id="k-kalash" viewBox="0 0 40 42">
          <path d="M20 16 C14 11 8 11 3 13 C8 17 14 18 20 16 Z" fill={C.green} />
          <path d="M20 16 C26 11 32 11 37 13 C32 17 26 18 20 16 Z" fill={C.green} />
          <circle cx="20" cy="10" r="6" fill={C.coconut} />
          <rect x="14" y="16" width="12" height="5" rx="1" fill={C.red} />
          <path d="M8 27 C8 41 32 41 32 27 C32 23 28 21 20 21 C12 21 8 23 8 27 Z" fill={C.gold} />
          <path d="M9 29 L31 29" stroke={C.red} strokeWidth="2" />
          <circle cx="20" cy="33" r="2" fill={C.red} />
        </symbol>
        <symbol id="k-lotus" viewBox="0 0 26 24">
          <path
            d="M13 5 C16 9 16 14 13 19 C10 14 10 9 13 5 Z M13 19 C8 18 5 15 3 11 C8 12 11 14 13 19 Z M13 19 C18 18 21 15 23 11 C18 12 15 14 13 19 Z"
            fill={C.gold}
          />
        </symbol>
        <symbol id="k-diya" viewBox="0 0 40 34">
          <path d="M20 2 C24 8 25 12 20 17 C15 12 16 8 20 2 Z" fill={C.marigold} />
          <path d="M20 7 C22 10 22 12 20 15 C18 12 18 10 20 7 Z" fill={C.marigoldCore} />
          <path d="M4 20 L36 20 C34 28 28 32 20 32 C12 32 6 28 4 20 Z" fill={C.red} />
          <path d="M10 24 L30 24" stroke={C.gold} strokeWidth="1.5" />
        </symbol>
        <symbol id="k-kairi" viewBox="0 0 18 18">
          <path
            d="M12 2 C17 3 18 9 15 13 C12 17 6 17 4 13 C2 9 6 6 9 8 C11 9 10 12 8 12"
            fill="none"
            stroke={C.gold}
            strokeWidth="1.4"
          />
          <circle cx="12" cy="6" r="1.2" fill={C.red} />
        </symbol>
        <symbol id="k-peacock" viewBox="0 0 48 48">
          {[
            [14, 14],
            [7, 25],
            [10, 37],
            [21, 43],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="5" fill={C.green} />
              <circle cx={cx} cy={cy} r="2.4" fill={C.blue} />
              <circle cx={cx} cy={cy} r="1" fill={C.marigold} />
            </g>
          ))}
          <path
            d="M30 42 C23 42 21 32 27 25 C29 21 31 15 35 13 C39 11 43 14 41 18 C39 21 37 25 38 31 C39 37 36 42 30 42 Z"
            fill={C.blue}
          />
          <path d="M41 15 L46 16 L41 17.5 Z" fill={C.gold} />
          <circle cx="38.5" cy="14.5" r="1" fill={C.white} />
          <path d="M37 12 L35 5 M38.5 11.5 L39 4 M40 12 L43 6" stroke={C.blue} strokeWidth="1" />
          <circle cx="35" cy="4.5" r="1.4" fill={C.blue} />
          <circle cx="39" cy="3.5" r="1.4" fill={C.blue} />
          <circle cx="43" cy="5.5" r="1.4" fill={C.blue} />
          <path d="M29 42 L28 48 M33 41 L34 48" stroke={C.brown} strokeWidth="1.4" />
        </symbol>

        <pattern id="k-toran" x="0" y="0" width="30" height="48" patternUnits="userSpaceOnUse">
          <path d="M15 12 C22 20 21 33 15 42 C9 33 8 20 15 12 Z" fill={C.green} />
          <path d="M15 14 L15 39" stroke={C.vein} strokeWidth="1" />
          <circle cx="0" cy="17" r="6" fill={C.marigold} />
          <circle cx="0" cy="17" r="2.4" fill={C.marigoldCore} />
          <circle cx="30" cy="17" r="6" fill={C.marigold} />
          <circle cx="30" cy="17" r="2.4" fill={C.marigoldCore} />
        </pattern>
        <pattern id="k-vine" x="0" y="0" width="16" height="40" patternUnits="userSpaceOnUse">
          <path d="M8 0 L8 40" stroke={C.gold} strokeWidth="1.2" />
          <path d="M8 12 C13 10 15 5 14 3 C10 4 8 7 8 12 Z" fill={C.green} />
          <path d="M8 32 C3 30 1 25 2 23 C6 24 8 27 8 32 Z" fill={C.green} />
          <circle cx="8" cy="20" r="2.4" fill={C.marigold} />
        </pattern>
        <pattern id="k-band" x="0" y="0" width="52" height="30" patternUnits="userSpaceOnUse">
          <use href="#k-lotus" x="0" y="4" width="26" height="24" />
          <use href="#k-kalash" x="29" y="3" width="22" height="23" />
        </pattern>
      </defs>
    </svg>
  );
}

export type MotifName = "kalash" | "lotus" | "diya" | "kairi" | "peacock";

/** One motif as an inline decorative icon. */
export function Motif({
  name,
  size,
  className = "",
  mirrored = false,
}: {
  name: MotifName;
  size: number;
  className?: string;
  mirrored?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      style={mirrored ? { transform: "scaleX(-1)" } : undefined}
    >
      <use href={`#k-${name}`} width={size} height={size} />
    </svg>
  );
}

/** Toran across the top: kumkum band, gold rule, marigolds and mango leaves. */
export function Toran() {
  return (
    <svg
      width="100%"
      height="48"
      aria-hidden="true"
      focusable="false"
      className="block shrink-0 print:hidden"
    >
      <rect x="0" y="0" width="100%" height="11" fill={C.red} />
      <rect x="0" y="11" width="100%" height="2" fill={C.gold} />
      <rect x="0" y="13" width="100%" height="35" fill="url(#k-toran)" />
    </svg>
  );
}

/** Lotus and kalash border, framed by gold rules. */
export function OrnamentBand({ className = "" }: { className?: string }) {
  return (
    <svg
      width="100%"
      height="34"
      aria-hidden="true"
      focusable="false"
      className={`block shrink-0 ${className}`}
    >
      <rect x="0" y="0" width="100%" height="2" fill={C.gold} />
      <rect x="0" y="2" width="100%" height="30" fill="url(#k-band)" />
      <rect x="0" y="32" width="100%" height="2" fill={C.gold} />
    </svg>
  );
}

/** Vines with leaves and marigold buds down both edges of the screen. */
export function SideVines() {
  const vine = (side: "left" | "right") => (
    <svg
      width="16"
      height="100%"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none fixed top-0 bottom-0 z-0 print:hidden ${side === "left" ? "left-0.5" : "right-0.5"}`}
      style={side === "right" ? { transform: "scaleX(-1)" } : undefined}
    >
      <rect x="0" y="0" width="16" height="100%" fill="url(#k-vine)" />
    </svg>
  );
  return (
    <>
      {vine("left")}
      {vine("right")}
    </>
  );
}

/** Gold rule with a lotus in the middle, under page headings. */
export function LotusDivider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2.5 ${className}`}>
      <div className="h-px flex-1 bg-rule-strong" />
      <Motif name="lotus" size={26} />
      <div className="h-px flex-1 bg-rule-strong" />
    </div>
  );
}

/**
 * A temple arch (gopuram outline) with a kalash on its peak and a peacock on either side,
 * framing its children (the date). The arch stretches with the width; the motifs keep their shape.
 */
export function TempleArch({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative pt-[64px] pb-3 ${className}`}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 338 160"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute inset-x-0 top-[28px] h-[calc(100%-28px)]"
      >
        <path
          d="M8 160 L8 74 C8 46 58 38 88 28 C118 18 148 16 169 10 C190 16 220 18 250 28 C280 38 330 46 330 74 L330 160"
          fill="none"
          stroke={C.gold}
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M16 160 L16 78 C16 54 62 46 92 36 C120 27 150 25 169 19 C188 25 218 27 246 36 C276 46 322 54 322 78 L322 160"
          fill="none"
          stroke={C.goldPale}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2">
        <Motif name="kalash" size={40} />
      </div>
      <div className="pointer-events-none absolute bottom-2 left-6">
        <Motif name="peacock" size={46} />
      </div>
      <div className="pointer-events-none absolute bottom-2 right-6">
        <Motif name="peacock" size={46} mirrored />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
