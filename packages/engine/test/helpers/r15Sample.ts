/** The R1.5 samples, shared by test/astronomy-engine.test.ts and the report. */
import { Engine } from "../../src/engine.ts";
import type { SwissEph } from "../../src/ephemeris/swe.ts";
import { jdUtFromInstant } from "../../src/time/julian.ts";
import { LocalTimeError } from "../../src/time/local.ts";
import {
  type PipelineDifference,
  pipelineDifferences,
  type RawDifference,
  rawDifferences,
} from "./astronomyEngine.ts";
import { randomMoments, seeded } from "./sample.ts";
import { loadWithSe1, se1Bytes, wasmBytes } from "./swe.ts";

export const RAW_COUNT = 2000;
export const PIPELINE_COUNT = 400;
/** 1900-01-01 and 2100-01-01, TT Julian days. */
export const JD_TT_1900 = 2415020.5;
export const JD_TT_2100 = 2488069.5;

export function rawSampleJdTt(): number[] {
  const rand = seeded(1505);
  return Array.from({ length: RAW_COUNT }, () => JD_TT_1900 + rand() * (JD_TT_2100 - JD_TT_1900));
}

export interface R15Result {
  raw: RawDifference[];
  pipeline: PipelineDifference[];
  momentsChecked: number;
  swe: SwissEph;
}

export async function runR15(): Promise<R15Result> {
  const swe = await loadWithSe1();
  const engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
  const raw = rawDifferences(swe, rawSampleJdTt());
  const pipeline: PipelineDifference[] = [];
  let momentsChecked = 0;
  for (const query of randomMoments(15, PIPELINE_COUNT)) {
    try {
      const report = engine.moment(query);
      pipeline.push(...pipelineDifferences(swe, report, jdUtFromInstant(report.record.utcInstant ?? "")));
      momentsChecked++;
    } catch (e) {
      if (!(e instanceof LocalTimeError)) throw e; // DST gap or overlap: rejected by design
    }
  }
  return { raw, pipeline, momentsChecked, swe };
}
