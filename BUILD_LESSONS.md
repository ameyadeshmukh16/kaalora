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

## 2026-12-20 (R0.1: own WASM build)
- Docker Desktop was installed per-user (`%LOCALAPPDATA%\Programs\DockerDesktop`), not in Program Files.
- Docker Hub pulls failed with TLS handshake timeouts several times in a row, then succeeded on retry; the host network was fine. Retry loops beat diagnosing a flaky VM network.
- Swiss Ephemeris compiled cleanly with emcc 7.0.5 on the first attempt using the upstream `SWEOBJ` file list; a flat shim (scalars in, caller-owned buffers out) kept the JS side trivial.
- Pin the toolchain image by digest, not just tag; with that, the rebuild is byte-identical, which makes "the shipped WASM is this source" checkable in CI.
- PowerShell 5.1 does not pipe a here-string into `git commit -F -`; write the message to a file.
