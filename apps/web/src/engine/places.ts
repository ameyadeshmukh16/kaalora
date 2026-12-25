/** The places the app offers (the two golden-fixture places). A gazetteer comes later. */
import type { Place } from "@kaalora/engine/types";
import type { PlaceId } from "../i18n/strings";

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
