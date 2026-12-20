import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { DayReport, MomentReport } from "../../src/types.ts";

export const repoRoot = fileURLToPath(new URL("../../../../", import.meta.url));

export interface GoldenFixture {
  dayReport: DayReport;
  momentReport: MomentReport;
}

export const goldenNames = ["mumbai_2026-12-18", "sangamner_2026-12-18"] as const;

export function loadGolden(name: (typeof goldenNames)[number]): GoldenFixture {
  const path = `${repoRoot}fixtures/golden/${name}.json`;
  return JSON.parse(readFileSync(path, "utf-8")) as GoldenFixture;
}
