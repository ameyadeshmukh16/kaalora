/**
 * Typed time input for the time picker: "16:30", "4:30 pm", "4.30pm", "1630", "930", "9",
 * also with Devanagari digits ("४:३०"). Returns "HH:MM" (24 h) or null. Text parsing only.
 */
const DEVANAGARI_ZERO = 0x0966;

function asciiDigits(text: string): string {
  return text.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO));
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function parseClock(text: string): string | null {
  const s = asciiDigits(text).trim().toLowerCase().replace(/\s+/g, "");
  const m = /^(\d{1,4})(?:[:.](\d{2}))?(am|pm|a|p)?$/.exec(s);
  if (!m) return null;
  const [, digits = "", minutePart, suffix] = m;
  let hour: number;
  let minute: number;
  if (minutePart !== undefined) {
    if (digits.length > 2) return null;
    hour = Number(digits);
    minute = Number(minutePart);
  } else if (digits.length <= 2) {
    hour = Number(digits);
    minute = 0;
  } else {
    hour = Number(digits.slice(0, digits.length - 2));
    minute = Number(digits.slice(-2));
  }
  if (minute > 59) return null;
  if (suffix) {
    if (hour < 1 || hour > 12) return null;
    const pm = suffix.startsWith("p");
    hour = (hour % 12) + (pm ? 12 : 0);
  } else if (hour > 23) {
    return null;
  }
  return `${pad2(hour)}:${pad2(minute)}`;
}

/**
 * Whether a wall clock on the Hindu day's date belongs after midnight: the Hindu day runs from
 * sunrise to the next sunrise, so a clock earlier than sunrise's clock is on the next date.
 */
export function isAfterMidnight(clock: string, sunriseClock: string | null): boolean {
  return sunriseClock !== null && clock < sunriseClock;
}
