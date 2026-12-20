# Build lessons

Appended during and after each build session: what broke, what took longer than expected, what to reuse. Newest at the bottom.

## 2026-12-20 (pre-build)
- Printed panchangs are edition-specific: the first copy analysed ("UM" code) computed sunrise for about Nagpur, not the user's city. Always record the edition code and reference city before reconciling.
- Moshier and `.se1` Swiss Ephemeris files agreed to 0.02 min on Panchang end times; offline Moshier may be enough for R1-R2.

## 2026-12-20 (Phase 0: scaffolding)
- `corepack enable` fails without admin on Windows (it writes to Program Files). Fix: `corepack enable --install-directory "$env:APPDATA\npm" pnpm`, after creating that folder (it was on PATH but missing).
- TypeScript 7 is "latest" on npm but typescript-eslint 8.76 only accepts `<6.1.0`; pinned 6.0.3. Check peer ranges before taking "latest".
- Astrodienst's FTP `ephe/` page now only points to GitHub; `.se1` files live in aloistr/swisseph `master/ephe`, not in the `v2.10.03` tag.
- Do the reference parity check first: regenerating the golden fixtures in a fresh venv (0 differences) proves the local setup before any engine comparison is trusted.
- Contract invariant checks are written against `types.ts` and run on the golden fixtures now, so the same helpers can test engine output in R1.
