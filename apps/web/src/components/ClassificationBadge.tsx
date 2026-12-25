import type { Classification } from "@kaalora/engine/types";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";

interface ClassificationBadgeProps {
  classification: Classification;
  language: Language;
  className?: string;
}

/**
 * Unboxed provenance label ("Calculated" or "Traditional rule") rendered cleanly
 * with subtle typographic color contrast and zero hard borders.
 */
export function ClassificationBadge({ classification, language, className = "" }: ClassificationBadgeProps) {
  const isCalculated = classification === "CALCULATED";
  const label = UI_STRINGS.badges[classification][language];

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight tracking-normal ${
        isCalculated ? "bg-calc-soft text-calc" : "bg-trad-soft text-trad"
      } ${className}`}
    >
      {label}
    </span>
  );
}
