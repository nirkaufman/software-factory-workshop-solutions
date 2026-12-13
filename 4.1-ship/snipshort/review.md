# Review — Add link expiry to snipshort

Reviewed: commits `387efd7`..`90f48a8` (Slices 1–5) against `plan.md` and ADRs 0001–0004.
`npm test`: 22 tests, 22 pass, 0 fail.

## Against the plan

- **Slice 1: Make the app testable (`387efd7`). Matches.** `createApp({ now, generateCode })` uses the real clock and `crypto.randomBytes` as defaults. `listen` runs only under `require.main === module`, and `"test": "node --test"` was added. There are no new dependencies (`node:test` and global `fetch`). The baseline tests cover create, redirect, unknown code → 404 and missing `url` → 400. Behaviour is unchanged.
- **Slice 2: No overwrite on code collision (`9632363`). Matches.** A `do … while (links.has(code))` loop regenerates the code on a collision (`server.js:30-32`). It is tested with an injected generator that collides once, and both links still resolve to their own URLs.
- **Slice 3: `isExpired(link, now)` (`7bb4b19`). Matches.** It returns `false` for a null `expiresAt` and `now >= expiresAt` in milliseconds otherwise (`server.js:7-10`). It is exported and not wired into any route in this commit. The unit test covers −1 ms, 0, +1 ms and null.
- **Slice 4: `ttlDays` on `POST /links` (`d1b6c06`). Matches, with one unplanned addition.**
  - Validation runs after the `url` check and before code generation (`server.js:24-32`). It accepts only integers 1..365 and treats missing or null as no expiry. The error text is exactly as planned. The stored shape is `{ url, createdAt, expiresAt }`, with `expiresAt = createdAt + ttlDays × 24h` as an ISO string or `null`. The redirect still ignores expiry, as the slice requires.
  - The tests cover 0, 1, 365, 366, 1.5, `"7"`, `true`, −1 and null. They also cover the `url` error winning, an invalid request storing nothing and generating no code, and the exact `expiresAt`.
  - **Not asked for:** `app.locals.links = links` (`server.js:20`) exposes the store on the app so tests can inspect it. It is harmless, since the app is in-memory and has no route that reads `app.locals`. But it is a test seam the slice didn't name. It is a nit, not a blocker.
- **Slice 5: 410 for expired links (`90f48a8`). Matches.** The lookup order is 404 → `isExpired(link, now())` → `res.sendStatus(410)` → redirect (`server.js:40-45`). Nothing is deleted or flagged on read. The HTTP tests cover −1 ms (302), exactly `expiresAt` (410) and +1 ms (410). They also cover a link without a TTL redirecting in the year 9000, and a repeat request still getting 410.

Nothing the plan asked for is missing. The only unplanned change is the `app.locals.links` seam above.

Nits that are not plan violations:
- `server.js:30-32`: the collision loop has no retry limit. A generator that always returns a code already in use would spin forever. This can't happen with 8 random hex characters, and the plan didn't ask for a limit.
- `test/server.test.js:157-158`: a stray double blank line.

## Against the decisions

- **ADR 0001: Absolute expiry timestamp. Upheld.**
  - No TTL is stored: the slice 4 test `deepEqual`s the whole record as `{ url, createdAt, expiresAt }`, and `server.js:36` stores only those keys.
  - Expiry is computed only once, at creation (`server.js:35`). The redirect never derives it from `createdAt`: `isExpired` reads only `expiresAt` (`server.js:9`).
  - A day is a fixed `DAY_MS` (24 h, `server.js:4`), with no timezone or calendar logic.
  - Null means the link never expires.
- **ADR 0002: Expired when `now >= expiresAt`. Upheld.**
  - The operator is `>=` with millisecond `getTime()` values and no rounding (`server.js:9`).
  - `isExpired` is the only place the comparison happens. Its one caller is `server.js:43`, and the comparison is not repeated inline anywhere.
  - The three required boundary cases are tested at both the unit level and the HTTP level.
- **ADR 0003: Keep expired links and never purge them. Upheld.**
  - Nothing ever deletes from `links`: there is no `links.delete`, sweeper or timer.
  - There is no expired or deleted flag. The GET handler only reads.
  - The order is 404 / 410 / redirect, as decided.
  - "Code generation must not quietly overwrite an existing entry, expired or not" holds: `server.js:30-32` checks `links.has(code)` whether or not the link has expired.
- **ADR 0004: TTL must be an integer from 1 to 365. Upheld.**
  - The field is named `ttlDays`, and both missing and null mean no expiry.
  - `Number.isInteger` rejects strings, booleans, fractions, `NaN` and `Infinity`. Nothing is coerced or clamped.
  - The error shape and text are exact.
  - Validation runs before `generateCode` (the test asserts `generatedCount() === 0`), and the `url` error wins.

No consequence of any ADR is violated.

## Behaviour (Playwright MCP)

Playwright MCP was connected and I used it to drive a real browser.

1. **Real app** (`node server.js` on :3200), driven from the browser with `fetch`:
   - `POST /links` returned 201 `{ code, url }`.
   - Visiting the code redirected, and the browser landed on the target URL.
   - An unknown code returned 404.
   - A body with no `url` returned 400 `url is required`.
   - `ttlDays` values 0, 366, 1.5, `"7"`, `true` and −1 each returned 400 with the ADR 0004 message.
   - `{ ttlDays: 0 }` with no `url` returned the `url` error.
   - `ttlDays` values 1, 365 and null each returned 201.
2. **Expiry**, which can't be watched in real time because the minimum TTL is 1 day. I ran the committed `createApp` from `server.js` in a throwaway scratchpad harness on :3201. Its injected `now` is the real clock plus an offset I could move with a test-only endpoint. The app's own code was not changed.
   - I created a link with `ttlDays: 1`. It redirected at creation time and still redirected at +1 day − 5 s.
   - At +1 day + 1 s it returned **410 "Gone"**, and a second request also returned 410.
   - A link with no TTL still redirected at +400 days.
   - An unknown code still returned 404.

The exact-millisecond boundary was not driven in the browser, because the harness offset is relative to a live clock. It is covered by the HTTP tests in slice 5.

## Verdict

**Ready for `/ship`.** All five slices do what the plan says, and no ADR consequence is violated. The tests (22/22) and the live run agree.

Optional cleanups, none of which block shipping:
- **For `/build` (nit):** either name the `app.locals.links` test seam in the plan or replace it with an injected store.
- **For `/build` (nit):** remove the double blank line at `test/server.test.js:157-158`.

The 410 body, showing expiry to the creator, changing expiry after creation and reusing codes are still open by design (see plan, "Out of scope"). They need `/decide` before any later `/plan`.
