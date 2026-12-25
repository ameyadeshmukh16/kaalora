/**
 * Time picker: a time chip that opens a panel with a typed-time field ("4:30 pm", "1630",
 * Devanagari digits) and hour and minute wheels, plus quick jumps (sunrise, sunset, now).
 * Pure input: it returns a wall clock "HH:MM"; the caller decides what instant that is.
 */
import {
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Clock } from "lucide-react";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { parseClock } from "../utils/clockInput";

const ITEM_PX = 44;
const WHEEL_PX = 220;
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

interface WheelProps {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
}

function Wheel({ label, values, value, onChange }: WheelProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);
  const index = Math.max(0, values.indexOf(value));

  // Keep the wheel on the selected value when it changes from outside (typed time, quick jump).
  useEffect(() => {
    const el = ref.current;
    if (el && Math.abs(el.scrollTop - index * ITEM_PX) > 1) el.scrollTo({ top: index * ITEM_PX });
  }, [index]);

  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  const pick = (i: number) => {
    const v = values[Math.min(values.length - 1, Math.max(0, i))];
    if (v !== undefined && v !== value) onChange(v);
  };

  const onScroll = () => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const el = ref.current;
      if (el) pick(Math.round(el.scrollTop / ITEM_PX));
    }, 110);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 };
    if (e.key in step) pick(index + (step[e.key] ?? 0));
    else if (e.key === "Home") pick(0);
    else if (e.key === "End") pick(values.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <div className="relative flex-1">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-1/2 h-11 -translate-y-1/2 rounded-xl bg-saffron-soft ring-1 ring-saffron/40"
      />
      <div
        ref={ref}
        role="listbox"
        aria-label={label}
        aria-activedescendant={`${id}-${value}`}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar relative overflow-y-auto snap-y snap-mandatory rounded-xl focus:outline-none focus:ring-2 focus:ring-saffron"
        style={{
          height: WHEEL_PX,
          paddingBlock: (WHEEL_PX - ITEM_PX) / 2,
          maskImage: "linear-gradient(to bottom, transparent, black 30%, black 70%, transparent)",
        }}
      >
        {values.map((v) => {
          const selected = v === value;
          return (
            <div
              key={v}
              id={`${id}-${v}`}
              role="option"
              aria-selected={selected}
              onClick={() => onChange(v)}
              className={`snap-center flex items-center justify-center font-mono tabular-nums cursor-pointer select-none ${
                selected ? "text-[24px] font-semibold text-ink" : "text-[18px] text-ink-muted"
              }`}
              style={{ height: ITEM_PX }}
            >
              {v}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SMALL_SCREEN = "(max-width: 639px)";

/** Phones get a bottom sheet; wider screens a popover under the time chip. */
function useSmallScreen(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(SMALL_SCREEN);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(SMALL_SCREEN).matches,
    () => false,
  );
}

export interface QuickTime {
  label: string;
  clock: string;
}

interface TimePickerProps {
  value: string; // "HH:MM"
  onChange: (clock: string) => void;
  language: Language;
  dayNote?: string | null; // e.g. "(next day)"
  quickTimes?: QuickTime[];
  onNow?: () => void;
}

export function TimePicker({ value, onChange, language, dayNote, quickTimes = [], onNow }: TimePickerProps) {
  const s = UI_STRINGS.timePicker;
  const panelId = useId();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const small = useSmallScreen();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const hour = value.slice(0, 2);
  const minute = value.slice(3, 5);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  // On a phone the sheet takes focus (not the text field, so the keyboard does not cover the wheels).
  useEffect(() => {
    if (open && small) panelRef.current?.focus();
  }, [open, small]);

  // Close on a pointer press outside the picker.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const submitTyped = () => {
    const clock = parseClock(text);
    if (!clock) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setText("");
    onChange(clock);
  };

  // A phone shows the panel as a bottom sheet over a backdrop, outside the page's layout (so the
  // sticky header and transformed ancestors cannot cover or clip it); wider screens, a popover.
  const placePanel = (panel: ReactNode): ReactNode =>
    small
      ? createPortal(
          <>
            <div className="fixed inset-0 z-50 bg-ink/30" aria-hidden="true" />
            {panel}
          </>,
          document.body,
        )
      : panel;

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${s.change[language]}: ${value}${dayNote ? ` ${dayNote}` : ""}`}
        onClick={() => {
          setInvalid(false);
          setOpen((o) => !o);
        }}
        className="flow-btn inline-flex min-h-[52px] items-center gap-3 rounded-full flow-surface pl-4 pr-3 cursor-pointer hover:bg-paper-soft"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-saffron text-accent-contrast">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="font-mono text-[24px] font-semibold tabular-nums text-ink">{value}</span>
        {dayNote && <span className="text-[12px] font-medium text-trad">{dayNote}</span>}
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open &&
        placePanel(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal={small}
            tabIndex={-1}
            aria-label={s.change[language]}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              }
            }}
            className={`animate-k-enter z-50 flow-sheet p-4 shadow-xl text-ink space-y-3 focus:outline-none ${
              small
                ? "fixed inset-x-0 bottom-0 rounded-t-3xl pb-[max(1rem,env(safe-area-inset-bottom))]"
                : "absolute left-0 top-full mt-2 w-[340px] rounded-3xl"
            }`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitTyped();
              }}
              className="space-y-1.5"
            >
              <label htmlFor={inputId} className="text-[13px] font-semibold text-ink">
                {s.typeLabel[language]}
              </label>
              <div className="flex gap-2">
                <input
                  id={inputId}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  autoFocus={!small}
                  value={text}
                  placeholder={s.typeHint[language]}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? `${inputId}-err` : undefined}
                  onChange={(e) => {
                    setText(e.target.value);
                    setInvalid(false);
                  }}
                  className="min-h-[46px] min-w-0 flex-1 rounded-2xl flow-tint px-4 text-[16px] text-ink border-0 focus:ring-2 focus:ring-saffron"
                />
                <button
                  type="submit"
                  className="flow-btn min-h-[46px] rounded-2xl bg-saffron px-4 text-[14px] font-semibold text-accent-contrast cursor-pointer hover:bg-saffron-deep"
                >
                  {s.set[language]}
                </button>
              </div>
              {invalid && (
                <p id={`${inputId}-err`} className="text-[12px] font-medium text-saffron-deep">
                  {s.invalid[language]}
                </p>
              )}
            </form>

            <div className="flex items-center gap-2">
              <Wheel
                label={s.hours[language]}
                values={HOURS}
                value={hour}
                onChange={(h) => onChange(`${h}:${minute}`)}
              />
              <span aria-hidden="true" className="font-mono text-[24px] font-semibold text-ink-muted">
                :
              </span>
              <Wheel
                label={s.minutes[language]}
                values={MINUTES}
                value={minute}
                onChange={(m) => onChange(`${hour}:${m}`)}
              />
            </div>

            {(quickTimes.length > 0 || onNow) && (
              <div className="space-y-1.5">
                <div className="text-[12px] font-semibold text-ink-muted">{s.quick[language]}</div>
                <div className="flex flex-wrap gap-2">
                  {quickTimes.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => onChange(q.clock)}
                      className="flow-btn min-h-[40px] rounded-full flow-tint px-3.5 text-[13px] font-semibold text-ink cursor-pointer hover:bg-paper-soft"
                    >
                      {q.label} <span className="font-mono text-ink-muted">{q.clock}</span>
                    </button>
                  ))}
                  {onNow && (
                    <button
                      type="button"
                      onClick={onNow}
                      className="flow-btn min-h-[40px] rounded-full bg-pop px-3.5 text-[13px] font-semibold text-pop-ink cursor-pointer"
                    >
                      {UI_STRINGS.common.now[language]}
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={close}
              className="flow-btn w-full min-h-[46px] rounded-full flow-tint text-[15px] font-semibold text-ink cursor-pointer hover:bg-paper-soft"
            >
              {s.done[language]}
            </button>
          </div>,
        )}
    </div>
  );
}
