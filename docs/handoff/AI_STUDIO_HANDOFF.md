# UI handoff: Google AI Studio (Build mode)

Audience: Ameya, working in Google AI Studio Build mode, and Claude Code, which integrates the result.
Role of AI Studio: **design and generate the UI only**, against a fixed engine contract and mock data. It does not define the architecture, does not compute astrology, and does not call Gemini in R1-R2.

## 1. Workflow
1. Start a new app in AI Studio Build mode (React + TypeScript).
2. Upload or paste three files as context:
   - `packages/engine/src/types.ts` (the contract)
   - `fixtures/golden/mumbai_2026-12-18.json` (realistic mock data: one `dayReport`, one `momentReport`)
   - `fixtures/golden/sangamner_2026-12-18.json` (second place, to test place switching)
3. Paste the prompt in section 3. Iterate on screens one at a time (section 4 order).
4. Export the code to GitHub or download it. Do **not** publish to Cloud Run yet; the app is not useful until the real engine is wired in.
5. Claude Code copies the components into `apps/web/`, replaces the mock loader with `KaaloraEngine`, and keeps the visual design.
6. Log every significant AI Studio prompt and what you changed in `PROMPTS.md` (showcase evidence).

## 2. Hard constraints for every generated screen
- Import types only from `types.ts`. Data comes from a single `useKaalora()` hook that returns mock JSON now and the real engine later.
- No date or astrology arithmetic in components (no computing Hora, Rahu Kalam, end times, signs). Format only: show times as `HH:mm`, with "+1" or a next-day marker after midnight.
- Every value shows its classification: a small badge "Calculated" or "Traditional rule". Interpretation text does not exist yet.
- Language toggle English / मराठी switches labels using `label.en` / `label.mr` from the data and a static UI-string table. Never machine-translate.
- No sign-in, no analytics, no external API calls, no Gemini calls.
- Must work offline once loaded (no CDN fonts at runtime; bundle fonts).

## 3. Prompt to paste into AI Studio
```
Build a mobile-first React + TypeScript web app called KAALORA: a daily Vedic Panchang and
"any moment" astrology viewer. The primary user is a senior Vedic astrology practitioner in Mumbai who
reads it every morning on an Android phone and sometimes on a laptop.

DATA: Use ONLY the TypeScript types in types.ts and the attached JSON fixtures (dayReport,
momentReport). Create a hook useKaalora() that loads these fixtures. Do not calculate any
astronomy or astrology in the UI; only display fields from the data. Times are ISO strings with
+05:30; display as HH:mm and mark times after midnight with "(next day)".

SCREENS (bottom tab bar, 4 tabs):
1. Today (Panchang): date and place header with a place switcher (Mumbai, Sangamner); sunrise
   and sunset; Vara; current and next Tithi, Nakshatra, Yoga, Karana with their end times;
   Moon sign and Sun sign; Rahu Kalam, Yamaganda, Gulika as three time bands.
2. Hora & Lagna: the 24 Horas as a vertical timeline split into Day and Night with the current
   Hora highlighted; below it the Lagna spans with exact change times and the Lagna lord.
3. Any Time: date, time (hour and minute) and place inputs; shows momentReport: current Hora
   and lord, Lagna and lord, Tithi, Nakshatra, Yoga, Karana, Moon sign, and a table of the 9
   grahas (sign, degree in sign as D° M', nakshatra, pada, Retrograde marker).
4. Settings: language (English / Marathi), conventions shown read-only (ayanamsha, node,
   sunrise model, rule-set version).

ON EVERY SCREEN: a small "Calculated" or "Traditional rule" badge next to each value (from the
classification field), and an info button that opens a "Calculation record" sheet showing the
record object (engine and ephemeris versions, tzdb version, conventions, place, UTC instant).

LANGUAGE: toggle English / मराठी. Use label.en / label.mr from the data for all astrological
names; keep a small static table for UI strings (provide both languages; mark Marathi strings
"for review").

DESIGN: calm, almanac-inspired, not mystical clip-art. Warm paper background, deep ink text,
one saffron accent, a second muted accent for "Traditional rule". Large readable type (base
18px, numbers 20-24px), high contrast (WCAG AA), tap targets at least 48px. Devanagari font
bundled locally (e.g. Mukta or Noto Sans Devanagari). Works well at 360px width and scales to
laptop with a two-column layout. No ads, no stars or zodiac clip-art, no gradients behind text.

NOT NOW: no login, no backend, no Gemini or AI text, no charts (D1/D9 come later), no
stock-market features.
```

## 4. Screen order and acceptance checklist
| Order | Screen | Accept when |
|---|---|---|
| 1 | Today | All fields from `dayReport.panchang`, `sun`, `kalams` visible; end times after midnight marked; readable at 360px without zoom |
| 2 | Hora & Lagna | 24 rows, contiguous, current Hora highlighted (for mock "now", use 14:30); Lagna change times to the minute |
| 3 | Any Time | Inputs drive which fixture loads (mock); 9-graha table with retrograde marker; degrees as D° M' |
| 4 | Settings | Language toggle switches every astrological label; conventions read-only |
| All | Classification badge and Calculation record sheet on every screen | Present and readable |

## 5. What Claude Code does with the export
- Moves components into `apps/web/src/`, keeps the design tokens.
- Replaces `useKaalora()` mock loading with the engine (`moment()`, `day()`).
- Removes any calculation logic AI Studio may have added despite the constraints.
- Adds the service worker (offline) and PWA manifest.
- Runs the UI checklist above against real engine output for Mumbai and Sangamner.

## 6. Later (not now)
- Compare view (R3): KAALORA vs Kalnirnay/AstroSage/Drik with difference and status.
- AI Studio deploy to Cloud Run (Starter Tier) is an option for a public demo URL once R3 passes; the primary hosting plan remains a static host for the PWA.
