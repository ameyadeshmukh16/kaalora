/** The tzdb bundled with the engine (tzdb/tzdb.json, IANA release in its `version`). Works offline. */
import data from "../../tzdb/tzdb.json" with { type: "json" };
import { Tzdb, type TzdbData } from "./tzdb.ts";

export const BUNDLED_TZDB: Tzdb = Tzdb.fromData(data as unknown as TzdbData);
