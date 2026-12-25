/**
 * App state. Every Panchang, Hora, Lagna and graha value comes from the engine (`day()`,
 * `moment()`); this hook only chooses which report to show and which span contains the
 * reference time (timestamp comparisons on engine output).
 */
import { useEffect, useMemo, useState } from "react";
import { LocalTimeError } from "@kaalora/engine/time/local";
import type { DayReport, Hora, Kalam, KaaloraEngine, LagnaSpan, Place } from "@kaalora/engine/types";
import type { Language, PlaceId } from "../i18n/strings";
import { PLACE_IDS, PLACES } from "../engine/places";
import { anyTimeQuery, anyTimeResult, customPlace, type CustomPlaceInput } from "../model/anyTime";
import { addDays, hinduDayAt } from "../model/hinduDay";
import { instantOfMs, instantOfWall, wallDate, wallOf, wallTime } from "../time/zoned";
import { isAfterMidnight } from "../utils/clockInput";
import { activeSpanIndex, isInstantInSpan } from "../utils/format";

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

  const [initial] = useState<NowState>(() => nowState(engine, "mumbai"));
  const [baseDate, setBaseDate] = useState<string>(initial.localDate);
  const [ref, setRef] = useState<RefClock>(initial.ref);

  // Any Time screen inputs (wall time at the selected place)
  const [anyDate, setAnyDate] = useState<string>(initial.anyDate);
  const [anyHour, setAnyHour] = useState<string>(initial.anyHour);
  const [anyMinute, setAnyMinute] = useState<string>(initial.anyMinute);
  // Any Time place: a listed city (shared with the other screens) or typed coordinates.
  const [anyPlaceMode, setAnyPlaceModeState] = useState<"list" | "custom">("list");
  const [customInput, setCustomInput] = useState<CustomPlaceInput>({
    name: "",
    latitude: "",
    longitude: "",
    timeZone: "Asia/Kolkata",
  });

  // Modals: Calculation Record, Morning Card
  const [recordOpen, setRecordOpen] = useState<boolean>(false);
  const [recordMode, setRecordMode] = useState<"day" | "moment">("day");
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
  const sunriseClock = dayReport.sun.sunrise ? wallTime(dayReport.sun.sunrise, timeZone) : null;
  const sunsetClock = dayReport.sun.sunset ? wallTime(dayReport.sun.sunset, timeZone) : null;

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
    setRef({ clock: wallTime(iso, timeZone), isNextDay: wallDate(iso, timeZone) > baseDate });
  };

  const isRefInDay = useMemo(() => {
    if (!dayReport.sun.sunrise || !dayReport.sun.nextSunrise) return false;
    return isInstantInSpan(refInstant, dayReport.sun.sunrise, dayReport.sun.nextSunrise);
  }, [dayReport.sun.nextSunrise, dayReport.sun.sunrise, refInstant]);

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
  const custom = useMemo(() => customPlace(customInput), [customInput]);
  const anyPlace: Place | null = anyPlaceMode === "list" ? place : custom.place;
  const momentResult = useMemo(
    () => (anyPlace ? anyTimeResult(engine, anyTimeQuery(anyDate, anyTimeFormatted, anyPlace)) : null),
    [engine, anyDate, anyTimeFormatted, anyPlace],
  );

  const setAnyPlaceMode = (mode: "list" | "custom") => {
    // Start the coordinates from the listed place, so the fields are never blank.
    if (mode === "custom" && customInput.name === "" && customInput.latitude === "")
      setCustomInput({
        name: place.name,
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        timeZone: place.timeZone,
      });
    setAnyPlaceModeState(mode);
  };

  const goToNow = (forPlace: PlaceId = placeId) => {
    const now = nowState(engine, forPlace);
    setBaseDate(now.localDate);
    setRef(now.ref);
  };

  const shiftDay = (days: number) => {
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
    dayReport,
    baseDate,
    nextDate,
    refClock: ref.clock,
    // A clock before this day's sunrise is after midnight, still in the same Hindu day.
    setRefClock: (clock: string) => setRef({ clock, isNextDay: isAfterMidnight(clock, sunriseClock) }),
    refIsNextDay: ref.isNextDay,
    sunriseClock,
    sunsetClock,
    refInstant,
    isRefInDay,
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
    anyPlaceMode,
    setAnyPlaceMode,
    customInput,
    setCustomInput,
    customErrors: custom.errors,
    anyPlace,
    anyTimeZone: anyPlace?.timeZone ?? timeZone,
    momentReport: momentResult?.report ?? null,
    momentError: momentResult?.error ?? null,
    resetAnyTime,
    recordOpen,
    recordMode,
    setRecordMode,
    openRecord,
    closeRecord: () => setRecordOpen(false),
    morningCardOpen,
    openMorningCard: () => setMorningCardOpen(true),
    closeMorningCard: () => setMorningCardOpen(false),
  };
}

export type KaaloraState = ReturnType<typeof useKaalora>;
