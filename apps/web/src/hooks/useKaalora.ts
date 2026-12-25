/**
 * App state. Every Panchang, Hora, Lagna and graha value comes from the engine (`day()`,
 * `moment()`); this hook only chooses which report to show and which span contains the
 * reference time (timestamp comparisons on engine output).
 */
import { useEffect, useMemo, useState } from "react";
import { LocalTimeError } from "@kaalora/engine/time/local";
import type { DayReport, Hora, Kalam, KaaloraEngine, LagnaSpan, MomentReport } from "@kaalora/engine/types";
import type { Language, PlaceId } from "../i18n/strings";
import { PLACE_IDS, PLACES } from "../engine/places";
import { addDays, hinduDayAt } from "../model/hinduDay";
import { addMinutes, instantOfMs, instantOfWall, wallDate, wallOf, wallTime } from "../time/zoned";
import { activeSpanIndex, getMinutesBetween, isInstantInSpan } from "../utils/format";

export type ThemeId = "marigold" | "peacock" | "lotus" | "twilight";
export type DayPhase = "dawn" | "noon" | "dusk" | "night";

export const THEME_IDS: ThemeId[] = ["marigold", "peacock", "lotus", "twilight"];

/** The reference time as the user sees it: a wall clock on the Hindu day's date or the next one. */
interface RefClock {
  clock: string;
  isNextDay: boolean;
}

interface NowState {
  localDate: string;
  ref: RefClock;
  anyDate: string;
  anyHour: string;
  anyMinute: string;
}

/** Hindu day, reference clock and Any Time inputs for the current instant at `placeId`. */
function nowState(engine: KaaloraEngine, placeId: PlaceId): NowState {
  const place = PLACES[placeId];
  const nowMs = Date.now();
  const { localDate } = hinduDayAt(engine, place, nowMs);
  const nowIso = instantOfMs(nowMs, place.timeZone);
  const wall = wallOf(nowIso, place.timeZone);
  return {
    localDate,
    ref: { clock: wall.slice(11, 16), isNextDay: wall.slice(0, 10) > localDate },
    anyDate: wall.slice(0, 10),
    anyHour: wall.slice(11, 13),
    anyMinute: wall.slice(14, 16),
  };
}

export function useKaalora(engine: KaaloraEngine) {
  const [placeId, setPlaceIdState] = useState<PlaceId>("mumbai");
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setThemeState] = useState<ThemeId>("marigold");
  const [autoTheme, setAutoTheme] = useState<boolean>(false);

  const [initial] = useState<NowState>(() => nowState(engine, "mumbai"));
  const [baseDate, setBaseDate] = useState<string>(initial.localDate);
  const [ref, setRef] = useState<RefClock>(initial.ref);
  const [isPlayingDay, setIsPlayingDay] = useState<boolean>(false);

  // Any Time screen inputs (wall time at the selected place)
  const [anyDate, setAnyDate] = useState<string>(initial.anyDate);
  const [anyHour, setAnyHour] = useState<string>(initial.anyHour);
  const [anyMinute, setAnyMinute] = useState<string>(initial.anyMinute);

  // Modals: Calculation Record, City Compare, Morning Card
  const [recordOpen, setRecordOpen] = useState<boolean>(false);
  const [recordMode, setRecordMode] = useState<"day" | "moment">("day");
  const [compareOpen, setCompareOpen] = useState<boolean>(false);
  const [morningCardOpen, setMorningCardOpen] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const place = PLACES[placeId];
  const timeZone = place.timeZone;

  const dayReport: DayReport = useMemo(
    () => engine.day({ localDate: baseDate, place }),
    [engine, baseDate, place],
  );

  const nextDate = useMemo(() => addDays(baseDate, 1), [baseDate]);

  /** The reference instant; a wall time in a DST gap or overlap falls back to sunrise. */
  const refInstant = useMemo(() => {
    const datePart = ref.isNextDay ? nextDate : baseDate;
    try {
      return instantOfWall(`${datePart}T${ref.clock}`, timeZone);
    } catch (e) {
      if (e instanceof LocalTimeError && dayReport.sun.sunrise) return dayReport.sun.sunrise;
      throw e;
    }
  }, [baseDate, nextDate, ref, timeZone, dayReport.sun.sunrise]);

  const setRefFromIso = (iso: string | null) => {
    if (!iso) return;
    setIsPlayingDay(false);
    setRef({ clock: wallTime(iso, timeZone), isNextDay: wallDate(iso, timeZone) > baseDate });
  };

  useEffect(() => {
    if (!isPlayingDay || !dayReport.sun.sunrise || !dayReport.sun.nextSunrise) return;
    const sunriseIso = dayReport.sun.sunrise;
    const totalMin = getMinutesBetween(sunriseIso, dayReport.sun.nextSunrise);

    const id = window.setInterval(() => {
      const elapsedMin = (Date.parse(refInstant) - Date.parse(sunriseIso)) / 60000;
      const nextMin = elapsedMin + 6 >= totalMin ? 0 : Math.max(0, elapsedMin + 6);
      const nextIso = addMinutes(sunriseIso, nextMin, timeZone);
      setRef({ clock: wallTime(nextIso, timeZone), isNextDay: wallDate(nextIso, timeZone) > baseDate });
    }, 90);

    return () => window.clearInterval(id);
  }, [isPlayingDay, refInstant, dayReport.sun.sunrise, dayReport.sun.nextSunrise, baseDate, timeZone]);

  const isRefInDay = useMemo(() => {
    if (!dayReport.sun.sunrise || !dayReport.sun.nextSunrise) return false;
    return isInstantInSpan(refInstant, dayReport.sun.sunrise, dayReport.sun.nextSunrise);
  }, [dayReport.sun.nextSunrise, dayReport.sun.sunrise, refInstant]);

  // Visual sun phase from the reference time against engine sunrise/sunset (theme only)
  const dayPhase: DayPhase = useMemo(() => {
    const { sunrise, sunset, nextSunrise } = dayReport.sun;
    if (!sunrise || !sunset || !nextSunrise) return "noon";
    const refMs = Date.parse(refInstant);
    const srMs = Date.parse(sunrise);
    const ssMs = Date.parse(sunset);
    const nsrMs = Date.parse(nextSunrise);
    const ninetyMin = 90 * 60000;
    const fortyFiveMin = 45 * 60000;

    if (refMs >= srMs && refMs < srMs + ninetyMin) return "dawn";
    if (refMs >= srMs + ninetyMin && refMs < ssMs - ninetyMin) return "noon";
    if (refMs >= ssMs - ninetyMin && refMs < ssMs + fortyFiveMin) return "dusk";
    if (refMs >= nsrMs - fortyFiveMin && refMs < nsrMs) return "dawn";
    return "night";
  }, [dayReport.sun, refInstant]);

  const phaseToTheme: Record<DayPhase, ThemeId> = {
    dawn: "lotus",
    noon: "marigold",
    dusk: "peacock",
    night: "twilight",
  };

  const effectiveTheme: ThemeId = autoTheme ? phaseToTheme[dayPhase] : theme;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", effectiveTheme);
  }, [effectiveTheme]);

  const setTheme = (next: ThemeId) => {
    setAutoTheme(false);
    setThemeState(next);
  };

  const activeHora: Hora | undefined = useMemo(
    () => dayReport.horas.find((h) => isInstantInSpan(refInstant, h.start, h.end)),
    [dayReport.horas, refInstant],
  );

  const activeLagna: LagnaSpan | undefined = useMemo(
    () => dayReport.lagnaSpans.find((l) => isInstantInSpan(refInstant, l.start, l.end)),
    [dayReport.lagnaSpans, refInstant],
  );

  const activeKalam: Kalam | undefined = useMemo(
    () => dayReport.kalams.find((k) => isInstantInSpan(refInstant, k.start, k.end)),
    [dayReport.kalams, refInstant],
  );

  // Span index at the reference time; outside the Hindu day, the first span (sunrise).
  const p = dayReport.panchang;
  const activeTithiIdx = Math.max(0, activeSpanIndex(p.tithi, refInstant));
  const activeNakshatraIdx = Math.max(0, activeSpanIndex(p.nakshatra, refInstant));
  const activeYogaIdx = Math.max(0, activeSpanIndex(p.yoga, refInstant));
  const activeKaranaIdx = Math.max(0, activeSpanIndex(p.karana, refInstant));
  const activeMoonSignIdx = Math.max(0, activeSpanIndex(p.moonSign, refInstant));

  // Any Time: engine.moment() for the entered wall time; a DST gap or overlap is shown, not guessed.
  const anyTimeFormatted = `${anyHour.padStart(2, "0")}:${anyMinute.padStart(2, "0")}`;
  const anyLocalDateTime = `${anyDate}T${anyTimeFormatted}`;
  const momentResult = useMemo(():
    { report: MomentReport; error: null } | { report: null; error: string } => {
    try {
      return { report: engine.moment({ localDateTime: anyLocalDateTime, place }), error: null };
    } catch (e) {
      if (e instanceof LocalTimeError) return { report: null, error: e.message };
      if (e instanceof Error && /invalid local date-time|must be YYYY/.test(e.message))
        return { report: null, error: e.message };
      throw e;
    }
  }, [engine, anyLocalDateTime, place]);

  const goToNow = (forPlace: PlaceId = placeId) => {
    const now = nowState(engine, forPlace);
    setIsPlayingDay(false);
    setBaseDate(now.localDate);
    setRef(now.ref);
  };

  const shiftDay = (days: number) => {
    setIsPlayingDay(false);
    setBaseDate((d) => addDays(d, days));
  };

  const setPlaceId = (next: PlaceId) => {
    setPlaceIdState(next);
  };

  const resetAnyTime = () => {
    const now = nowState(engine, placeId);
    setAnyDate(now.anyDate);
    setAnyHour(now.anyHour);
    setAnyMinute(now.anyMinute);
  };

  const openRecord = (mode: "day" | "moment") => {
    setRecordMode(mode);
    setRecordOpen(true);
  };

  return {
    engine,
    places: PLACE_IDS,
    placeId,
    place,
    timeZone,
    setPlaceId,
    language,
    setLanguage,
    theme: effectiveTheme,
    selectedTheme: theme,
    setTheme,
    autoTheme,
    setAutoTheme,
    dayPhase,
    dayReport,
    baseDate,
    nextDate,
    refClock: ref.clock,
    setRefClock: (clock: string) => {
      setIsPlayingDay(false);
      setRef((r) => ({ ...r, clock }));
    },
    refIsNextDay: ref.isNextDay,
    setRefIsNextDay: (val: boolean | ((prev: boolean) => boolean)) => {
      setIsPlayingDay(false);
      setRef((r) => ({ ...r, isNextDay: typeof val === "function" ? val(r.isNextDay) : val }));
    },
    refInstant,
    isRefInDay,
    isPlayingDay,
    togglePlayDay: () => setIsPlayingDay((v) => !v),
    setRefFromIso,
    goToNow: () => goToNow(),
    shiftDay,
    activeHora,
    activeLagna,
    activeKalam,
    activeTithiIdx,
    activeNakshatraIdx,
    activeYogaIdx,
    activeKaranaIdx,
    activeMoonSignIdx,
    anyDate,
    setAnyDate,
    anyHour,
    setAnyHour,
    anyMinute,
    setAnyMinute,
    anyTimeFormatted,
    momentReport: momentResult.report,
    momentError: momentResult.error,
    resetAnyTime,
    recordOpen,
    recordMode,
    setRecordMode,
    openRecord,
    closeRecord: () => setRecordOpen(false),
    compareOpen,
    openCompare: () => setCompareOpen(true),
    closeCompare: () => setCompareOpen(false),
    morningCardOpen,
    openMorningCard: () => setMorningCardOpen(true),
    closeMorningCard: () => setMorningCardOpen(false),
  };
}

export type KaaloraState = ReturnType<typeof useKaalora>;
