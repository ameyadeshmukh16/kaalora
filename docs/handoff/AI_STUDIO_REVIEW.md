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
