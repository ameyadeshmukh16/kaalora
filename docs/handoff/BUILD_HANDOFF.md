# Build handoff: Claude Code

Audience: Claude Code (or any engineer) building KAALORA from this repo.
Source of truth: `discovery/brief/idea_brief_v3_final.md` (locked). This file turns it into a build order. If the two disagree, the brief wins; log the conflict in `discovery/STATUS.md`.

## 0. Read first
1. `CLAUDE.md` (repo rules)
2. `discovery/brief/idea_brief_v3_final.md` sections 4-12
3. `packages/engine/src/types.ts` (the engine API contract)
4. `discovery/reconciliation/kalnirnay_pilot_findings.md` (evidence behind the defaults)
5. `fixtures/golden/*.json` (reference outputs from `reference/generate_fixture.py`)

## 1. Ground rules
- The engine is the product. No UI work beyond a debug page until R0 passes.
- No astrology calculation in UI code. The UI only renders `DayReport` and `MomentReport`.
- No LLM calls anywhere in R0-R2.
- Never adjust our values to match a reference source. Differences are logged, not fudged.
- Every change to `types.ts`, a convention default or a rule table is a logged decision in `discovery/STATUS.md`.
- Licence: the whole project is AGPL-3.0 (Swiss Ephemeris requirement). Do not add dependencies with incompatible licences.
- Keep two running logs (see section 7): `BUILD_LESSONS.md` and `PROMPTS.md`.

## 2. Target structure
```
packages/engine/        TypeScript engine (pure functions, no DOM)
  src/types.ts          contract (exists)
  src/ephemeris/        Swiss Ephemeris WASM adapter (only place that touches WASM)
  src/time/             local time <-> UTC via bundled tzdb
  src/events/           bracket-then-solve root finder
  src/panchang/ ...     tithi, nakshatra, yoga, karana, sun, hora, kalam, lagna
  src/rules/            versioned JSON rule tables (Hora order, kalam segments, lords, names en/mr)
  test/                 unit, invariant, conformance, regression
apps/web/               React + Vite PWA (UI from Google AI Studio lands here)
reference/              Python reference scripts (pyswisseph) - generate fixtures, not shipped
fixtures/               golden JSON, Kalnirnay CSVs, JPL fixtures
docs/                   brief, status, handoffs, reconciliation
```
Tooling: pnpm workspaces, TypeScript strict, Vitest, ESLint + Prettier, GitHub Actions CI.

## 3. Build order with acceptance criteria

### R0: Calculation spike (do this first; it can kill or change the plan)
| Step | Work | Done when |
|---|---|---|
| R0.1 | Pick the WASM build. Candidates: `swisseph-wasm` (npm), `@swisseph/browser` (Moshier built in), or compiling the Swiss Ephemeris C source with Emscripten ourselves. Record version, licence, size | Decision and reasons in STATUS.md; Swiss Ephemeris version pinned (2.10.03 unless a reason to move) |
| R0.2 | Minimal Vite page that loads the WASM and prints 9 graha longitudes for a fixed instant | Values match `fixtures/golden/mumbai_2026-12-18.json` (generated with `.se1` files) within 1 arc-second using `.se1` files, or within 5 arc-seconds using Moshier; record the measured difference |
| R0.3 | Ephemeris data strategy: Moshier only, or `.se1` files bundled for offline | Pilot showed Moshier equals `.se1` at minute precision; confirm, measure bundle size |
| R0.4 | Sunrise via `swe_rise_trans` with `SE_BIT_NO_REFRACTION` (SUN-LIMB-NOREFR) at Mumbai | Matches `fixtures/kalnirnay/sun_2026_mumbai_edition.csv`: 100% within 1 min |
| R0.5 | One Tithi end time and one Lagna change through the solver | Match golden fixture within 1 s (solver precision) |
| R0.6 | Browser matrix: Chrome Android, Safari iOS, Chrome and Safari desktop | Same outputs to the arc-second on all four; load time and WASM size recorded |
| R0.7 | Offline: service worker caches WASM and data; airplane-mode reload computes | Works on a phone in airplane mode |
| R0.8 | tzdb: choose a bundled IANA tzdb whose version string is readable at runtime | Version appears in `CalculationRecord.tzdbVersion` |

**R0 exit gate:** all rows done; numbers recorded in STATUS.md. If WASM fails on iOS Safari, stop and report before any workaround.

### R1: Daily Panchang and planets
| Step | Work | Done when |
|---|---|---|
| R1.1 | `engine.moment()` full `MomentReport`. **First resolve open decision OD-1** (in STATUS.md): should `CalculationRecord` identify the ephemeris data files (DE441 `.se1`, see `packages/engine/ephe/SOURCE.md`)? | Golden fixtures pass (Mumbai, Sangamner); OD-1 decided and logged |
| R1.2 | Panchang spans with half-open intervals; karana fixed-karana mapping | Golden fixtures pass; Kalnirnay Jan/Apr CSVs within 2.5 min (documented ~1.2 min offset) |
| R1.3 | Invariant tests | Ketu = Rahu + 180; tithi advances by 1 at each boundary; spans contiguous; 24 horas contiguous from sunrise to next sunrise |
| R1.4 | Conformance test vs JPL Horizons per the contract in brief section 9 (TT, geocentric, apparent ecliptic of date; versions recorded) | Report with error distribution per body committed to `docs/accuracy/` |
| R1.5 | Independent cross-check vs Astronomy Engine (MIT, npm `astronomy-engine`) | All bodies within 1.5 arc-minutes over 1900-2100 sample |
| R1.6 | Web: Daily Panchang screen + Planet table from AI Studio UI, wired to the engine. Open decision OD-2 (Safari iOS check, deferred from R0.6) stays open: deferred to the very end by the user on 2026-12-25 (no Apple device available); see `discovery/STATUS.md` | Primary user reviews the daily view for Mumbai; OD-2 checked before the primary user relies on an Apple device |

### R2: Time intelligence
| Step | Work | Done when |
|---|---|---|
| R2.1 | Hora table (Hindu day sunrise to sunrise; first lord = weekday lord of that sunrise) | Test: a time at 03:00 belongs to the previous day's Hora table |
| R2.2 | Rahu Kalam, Yamaganda, Gulika from rule tables | All 7 weekdays tested |
| R2.3 | Lagna spans and exact change times; hourly Lagna table with planets in Lagna | Bracketed every 5 min, solved to 1 s, verified 1 s either side |
| R2.4 | Any Time view (minute-level, any place) | Father's example (18 Dec 2026, 14:30, Sangamner) matches golden fixture |
| R2.5 | Minimum hourly analysis (Moon sign/nakshatra, aspects rule-set v1, Lagnesh house, Jupiter/Saturn/Mars positions) | Contents agreed with the primary user first |

R3 onwards: see the brief, section 10. Do not start until R2's exit gate passes.

## 4. Risks to test first
1. WASM on iOS Safari (memory, module loading).
2. Bundle size if `.se1` files are needed offline.
3. Lagna near sign boundaries at high precision.
4. Hora assignment for times between midnight and sunrise.
5. DST-zone input (rejected with a prompt, not guessed).

## 5. Cut list (if something must give)
Cut in this order: R1.5 cross-check automation (keep a manual run), PWA install polish, Sangamner/other-city gazetteer beyond Mumbai, compare view. Never cut: golden fixtures, invariants, calculation record, offline compute.

## 6. Demo script (for a 90-second showcase video once R2 is done)
1. Open on phone in airplane mode; today's Panchang for Mumbai appears.
2. Tap "Any Time", enter 18 Dec 2026 14:30 Sangamner; Hora, Lagna, 9 grahas appear.
3. Open the calculation record drawer: conventions, versions, unrounded values.
4. Compare view: KAALORA vs Kalnirnay Mumbai for a date; sunrise matches, Tithi end shows the logged ~1-minute difference with its status.
5. Toggle Marathi.

## 7. Logs to keep while building
- `BUILD_LESSONS.md`: append during and after each session: what broke, what took longer than expected, what to reuse. Date each entry.
- `PROMPTS.md`: the AI-usage log. For each significant step, record the prompt intent, what the AI produced, what you changed and why, and how you verified it. This is part of the showcase.

## 8. Open items owned by the primary user
- Rahu node: mean or true (default MEAN until he confirms).
- Contents of the minimum hourly analysis (R2.5).
- Marathi labels in `reference/names.py` and the rule tables: review once.
