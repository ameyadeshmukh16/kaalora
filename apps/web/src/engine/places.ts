/**
 * The places the app offers (the two golden-fixture places), grouped by state so the picker is
 * already State then City. A bundled all-India gazetteer comes later and fills the same shape.
 */
import type { Place } from "@kaalora/engine/types";
import type { PlaceId, StateId } from "../i18n/strings";

export const PLACES: Record<PlaceId, Place> = {
  mumbai: {
    name: "Mumbai",
    latitude: 18.975,
    longitude: 72.826,
    elevationM: 0,
    timeZone: "Asia/Kolkata",
    source: "gazetteer",
  },
  sangamner: {
    name: "Sangamner",
    latitude: 19.567,
    longitude: 74.211,
    elevationM: 0,
    timeZone: "Asia/Kolkata",
    source: "manual",
  },
};

export const PLACE_IDS: PlaceId[] = ["mumbai", "sangamner"];

/** The state each place belongs to. */
export const PLACE_STATE: Record<PlaceId, StateId> = {
  mumbai: "MH",
  sangamner: "MH",
};

/** States that have at least one place, in list order. */
export const STATE_IDS: StateId[] = [...new Set(PLACE_IDS.map((id) => PLACE_STATE[id]))];

/** The places of one state, in list order. */
export function placesInState(state: StateId): PlaceId[] {
  return PLACE_IDS.filter((id) => PLACE_STATE[id] === state);
}
