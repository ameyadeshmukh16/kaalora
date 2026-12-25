# AI Studio UI export: review (2026-12-20)

Audience: whoever integrates the UI into `apps/web` at R1.6.
Export reviewed: the local AI Studio download (React 19 + Vite + Tailwind 4). It is not in this repo yet; it is copied in at R1.6, with the fixes below.
Checked against: `docs/handoff/AI_STUDIO_HANDOFF.md` sections 2 and 4, and `packages/engine/src/types.ts`.

## Verdict
The structure and design are accepted. Fix items 1-4 before or during integration. Fix items 5-8 during integration. Items 9-10 are decisions for the primary user and Ameya.

## What passes
- `types.ts` and both fixtures are byte-identical to the repo's (apart from today's comment fix). No contract drift.
- All data flows through a single `useKaalora()` hook. Components import only contract types.
- All astrological names come from `label.en` / `label.mr`. Marathi UI strings are all marked "for review".
- No network, Gemini or analytics calls in `src/`. The only browser API used is the clipboard (Morning Card copy).
- Fonts are bundled via `@fontsource` (Mukta, Lora, IBM Plex Mono). There is no CDN at runtime.
- Classification badges are present. The calculation record sheet is on every screen. "(next day)" markers appear on Panchang, Hora and Lagna times.
- The Any Time screen says honestly that only the 14:30 fixture exists, rather than faking other times.
- Tap targets are 44-50 px. Spans are treated as half-open.

## Must fix (principles or contract)
1. **AI Studio server template.** Remove `@google/genai`, `express`, `dotenv`, `tsx`, `.env.example`, `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` in `metadata.json`, and the AI Studio README. `App.tsx` carries an `SPDX-License-Identifier: Apache-2.0` header; replace it, because the project is AGPL-3.0.
2. **Hardcoded IST.** `addMinutesToIstIso`, `FIXTURE_OFFSET = '+05:30'` and the `istNote` string assume Asia/Kolkata. The contract allows any IANA zone. When the scrubber or dial picks an instant, it must convert through the engine's bundled tzdb (R0.8), using `place.timeZone`, not a fixed offset.
3. **"Clean windows" is a derived result computed in the UI.** `computeCleanWindows` subtracts the Kalams from the daytime. Arithmetically this is formatting, but it introduces a new practitioner-facing concept. Either the engine provides it (a contract change, classified `TRADITIONAL_RULE`, logged), or it is dropped. Primary user to decide.
4. **Tithi phase disc.** `TithiPhaseDisc` approximates the Moon's illumination linearly from the tithi index. As an icon this is fine, but it must not be presented as data ("Lunar phase"). If a real illumination value is wanted, the engine should provide it (`swe_pheno_ut`), which is a contract change.

## Bugs
5. The Moon sign on Today and in the Morning Card always shows `moonSign[0]`, not the span active at the reference time. This is wrong on days when the Moon changes sign.
6. The Morning Card uses `getIsoTime()` for end times. End times after midnight lose the "(next day)" marker, which violates handoff rule 2.
7. City Compare:
   - the "Hora #9" label is hardcoded;
   - the "Lagna longitude" row shows degree-in-sign values but a delta computed from full longitudes;
   - Lagna spans are paired by index, not by sign;
   - `key={mSpan.sign.id}` can repeat.
8. The calculation record sheet omits unrounded values, which the brief's hero requires ("unrounded values" on every screen). Add a raw-values section (longitudes, speeds, exact instants).

## Decisions (not defects)
9. **Visual direction differs from the handoff brief.** The brief asked for one saffron accent, one muted accent, no gradients behind text, and a calm look. The export has four bold themes, radial gradients behind body text, a spinning sun and pulse animations. The primary user judges readability in his daily-view review (R1.6).
10. **Extra features beyond the screen list:** City Compare, Morning Card, Play day, theme cycling. They are fine as presentation. City Compare is not the R3 compare view (which compares against Kalnirnay/AstroSage/Drik using `Comparison`).

## Dependency licences (for `docs/dependencies.md` at integration)
react, react-dom, vite, @vitejs/plugin-react, tailwindcss: MIT. lucide-react: ISC. @fontsource fonts: OFL-1.1 (fonts) / MIT (packaging). All compatible with AGPL-3.0.

## Resolution at integration (R1.6, 2026-12-25)
The export now lives in `apps/web/src`, wired to `@kaalora/engine` (WASM, bundled `.se1` and tzdb loaded in the browser; no fixture snapshots). `apps/web/test/boundary.test.ts` keeps the fixes from regressing.
1. Fixed. No AI Studio server files or dependencies were copied; `App.tsx` carries `SPDX-License-Identifier: AGPL-3.0-only`.
2. Fixed. All wall times go through the engine's tzdb with `place.timeZone` (`src/time/zoned.ts`); there is no fixed offset anywhere in `src`. The Hindu date for "now" switches at the engine's sunrise (`src/model/hinduDay.ts`). A wall time in a DST gap or overlap shows an error instead of a guess.
3. Dropped for now. Clean windows are removed until the primary user decides; if kept, they come from the engine as a `TRADITIONAL_RULE`.
4. Kept as a decorative icon only, not labelled as a lunar phase value.
5. Fixed. Today and the Morning Card show the Moon sign span active at the reference time.
6. Fixed. The Morning Card keeps "(next day)" markers, also in the copied summary.
7. Fixed. City Compare computes both places with the engine: the Hora row uses the real number, the Lagna row compares full longitudes, Lagna spans are paired by sign, and keys are unique.
8. Fixed. The record sheet adds the ephemeris files (name, source, SHA-256) and unrounded values (longitudes, speeds, exact instants).
9. Open, for the primary user's daily-view review.
10. Kept as presentation.

## After the primary user's review (2026-12-25)
- Item 3: clean windows are back, computed by the engine (`DayReport.cleanWindows`, contract v0.3, `TRADITIONAL_RULE`), with the export's definition: daytime minus the three kalams.
- Item 9: readable, but the colours should feel Indian and devotional, with traditional frames; a redesign follows from mockups he chooses between.
- Item 9 resolved: he chose "Mandir gold" with pictorial patterns (a toran of mango leaves and marigolds, a temple arch with a kalash and peacocks, lotus, diya and kairi motifs). It replaces the four themes and the theme switcher; there are no gradients behind text. The motifs are inline SVG in `apps/web/src/components/Ornaments.tsx`, so they work offline.
- Item 10: Day Dial, Play day and City Compare removed as not useful in practice; Morning Card moved to a share icon; place tabs replaced by a dropdown.
