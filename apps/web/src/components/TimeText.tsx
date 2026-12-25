import type { Language } from "../i18n/strings";
import { formatTimeWithDay } from "../utils/format";

interface TimeTextProps {
  iso: string | null;
  baseDate: string;
  /** IANA zone of the place; the time is shown as that zone's wall clock (engine tzdb). */
  timeZone: string;
  language: Language;
  showPrevDay?: boolean;
  sizeClass?: string;
  noteClass?: string;
}

/**
 * Displays an engine instant as HH:mm (Western digits) in the place's zone,
 * appending "(next day)" when its local date falls after baseDate.
 */
export function TimeText({
  iso,
  baseDate,
  timeZone,
  language,
  showPrevDay = false,
  sizeClass = "text-[20px] font-semibold",
  noteClass = "text-[13px] font-normal text-ink-muted",
}: TimeTextProps) {
  const { time, dayNote } = formatTimeWithDay(iso, baseDate, timeZone, language, { showPrevDay });

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
      <span className={sizeClass}>{time}</span>
      {dayNote && <span className={`whitespace-nowrap ${noteClass}`}>{dayNote}</span>}
    </span>
  );
}
