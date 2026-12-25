/** Seeded samples of places, dates and wall times shared by the invariant and cross-check tests. */
import { civilFromDays, daysFromCivil } from "../../src/time/civil.ts";
import type { Place } from "../../src/types.ts";

export const PLACES: Place[] = [
  { name: "Mumbai", latitude: 18.975, longitude: 72.826, timeZone: "Asia/Kolkata", source: "gazetteer" },
  { name: "Delhi", latitude: 28.6139, longitude: 77.209, timeZone: "Asia/Kolkata", source: "manual" },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707, timeZone: "Asia/Kolkata", source: "manual" },
  { name: "Kathmandu", latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", source: "manual" },
  { name: "London", latitude: 51.5074, longitude: -0.1278, timeZone: "Europe/London", source: "manual" },
  { name: "New York", latitude: 40.7128, longitude: -74.006, timeZone: "America/New_York", source: "manual" },
  { name: "Sydney", latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney", source: "manual" },
];

/** Park-Miller generator: the same sample on every run. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

export const pad = (n: number): string => String(n).padStart(2, "0");

export const dateOf = (days: number): string => {
  const { year, month, day } = civilFromDays(days);
  return `${year}-${pad(month)}-${pad(day)}`;
};

export const FIRST_DAY = daysFromCivil(1900, 1, 1);
export const LAST_DAY = daysFromCivil(2099, 12, 31);

/** `count` random wall times, 1900-2099, at random places from PLACES. */
export function randomMoments(seed: number, count: number): Array<{ place: Place; localDateTime: string }> {
  const rand = seeded(seed);
  const out: Array<{ place: Place; localDateTime: string }> = [];
  for (let i = 0; i < count; i++) {
    const place = PLACES[Math.floor(rand() * PLACES.length)] ?? PLACES[0];
    const days = FIRST_DAY + Math.floor(rand() * (LAST_DAY - FIRST_DAY));
    const minuteOfDay = Math.floor(rand() * 1440);
    if (!place) throw new Error("no place");
    out.push({
      place,
      localDateTime: `${dateOf(days)}T${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`,
    });
  }
  return out;
}
