import type { GrahaId } from "@kaalora/engine/types";

export const GRAHA_SYMBOL: Record<GrahaId, string> = {
  SUN: "☉",
  MOON: "☽",
  MARS: "♂",
  MERCURY: "☿",
  JUPITER: "♃",
  VENUS: "♀",
  SATURN: "♄",
  RAHU: "☊",
  KETU: "☋",
};

const GRAHA_BADGE_CLASSES: Record<GrahaId, string> = {
  SUN: "bg-saffron-soft text-saffron border-saffron-border",
  MOON: "bg-calc-soft text-calc border-calc-border",
  MARS: "bg-saffron-soft text-saffron-deep border-saffron-border",
  MERCURY: "bg-calc-soft text-calc border-calc-border",
  JUPITER: "bg-paper-soft text-gold border-rule-strong",
  VENUS: "bg-trad-soft text-trad border-trad-border",
  SATURN: "bg-trad-soft text-trad border-trad-border",
  RAHU: "bg-paper-soft text-ink-muted border-rule-strong",
  KETU: "bg-paper-soft text-ink-muted border-rule-strong",
};

interface GrahaGlyphProps {
  graha: GrahaId;
  size?: "sm" | "md";
}

export function GrahaGlyph({ graha, size = "md" }: GrahaGlyphProps) {
  const dims = size === "sm" ? "h-6 w-6 text-[13px]" : "h-7 w-7 text-[15px]";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border font-sans leading-none ${dims} ${GRAHA_BADGE_CLASSES[graha]}`}
    >
      {GRAHA_SYMBOL[graha]}
    </span>
  );
}
