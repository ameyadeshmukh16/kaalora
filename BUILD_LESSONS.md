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

## 2026-12-20 (R0.2: graha longitudes, debug page)
- Swiss Ephemeris silently falls back to Moshier when `.se1` files are missing; the returned flags say what was really used. The adapter reports that, and a test pins it, so the calculation record cannot claim SWIEPH falsely.
- Re-read `HEAPF64` after every call: with `ALLOW_MEMORY_GROWTH` the heap buffer can be replaced.
- A conformance test that skips when local-only data is missing keeps CI honest (Moshier always runs) without committing data before its decision step.
- `crypto.subtle` is unavailable on plain-http LAN pages (phones in R0.6); use a tiny FNV-1a hash for the cross-browser output check.
- Headless Edge hands off to an already-running Edge and prints nothing; headless Chrome with its own `--user-data-dir` and `--dump-dom` works for a quick render check.
- The Emscripten glue built with `ENVIRONMENT=web,worker,node` makes Vite warn about externalising `node:module`; harmless (Node-only branch), but a web-only build would drop it if size matters.
