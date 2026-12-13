# Plan — Add link expiry to snipshort

Decisions this plan follows: 0001, 0002, 0003, 0004

## Slices

1. Make the app testable and add baseline tests — `server.js` exports `createApp({ now, generateCode })`; both default to the real clock and the real code generator. `server.js` calls `listen` only when run directly (`require.main === module`). `package.json` gets `"test": "node --test"`. New `test/server.test.js` uses the built-in `node:test` and global `fetch`, so there are no new dependencies. It covers today's behaviour: create a link, redirect, unknown code gives 404, missing `url` gives 400. No behaviour changes. — groundwork for the tests at the exact expiry instant that ADR 0002 requires, which need an injectable `now`.
2. Code generation never overwrites an existing entry — `server.js`, tests. When a generated code is already in `links`, generate a new one instead of overwriting the entry. Tested with an injected `generateCode` that collides once. — follows ADR 0003 ("Code generation must not quietly overwrite an existing entry, expired or not").
3. Add the `isExpired(link, now)` predicate — `server.js` (exported), tests. Returns `false` when `expiresAt` is null; otherwise returns `now >= expiresAt`, compared in milliseconds. Unit tests cover `expiresAt − 1ms` (live), exactly `expiresAt` (expired), `expiresAt + 1ms` (expired) and null (live). Not wired into any route yet. — follows ADR 0002, ADR 0001.
4. Accept `ttlDays` on `POST /links` — `server.js`, tests.
   - Validation runs after the existing `url` check and before any code is generated. A valid value is a JSON number that is an integer with `1 <= ttlDays <= 365`; a missing or null value means no expiry. Anything else gets `400 { "error": "ttlDays must be an integer from 1 to 365" }`, and no link is stored.
   - A stored link is `{ url, createdAt, expiresAt }`. `expiresAt = createdAt + ttlDays × 24h`, stored as an ISO string, or `null` when there is no TTL. The TTL itself is not stored.
   - Tests cover the boundary values 0, 1, 365 and 366; `1.5`, `"7"`, `true`, a negative value and `null`; the `url` error winning when both fields are invalid; an invalid request storing nothing; and the stored `expiresAt` being correct.
   - The redirect still ignores expiry, so the app stays working.
   - Follows ADR 0004, ADR 0001.
5. `GET /:code` returns 410 for expired links — `server.js`, tests.
   - Lookup order: unknown code gives 404; known and `isExpired(link, now())` gives 410 via `res.sendStatus(410)`; otherwise redirect. Nothing is deleted or flagged on read.
   - HTTP tests use an injected clock at `expiresAt − 1ms` (redirect), exactly `expiresAt` (410) and `+1ms` (410). Further tests: a link with no TTL still redirects far in the future, and an expired link still returns 410 when requested again.
   - Follows ADR 0002, ADR 0003.

## Out of scope

- **410 response body:** still open in brief.md. This plan only sends the status code with Express's default "Gone" text, which mirrors the existing bare-text 404. A designed page or JSON body needs a `/decide` pass and a later `/plan`.
- **Showing expiry to the creator:** still open. The create response stays `{ code, url }`, and no listing is added.
- **Changing expiry after creation:** still open. Expiry is set only at creation.
- **Reusing short codes:** not done. ADR 0003 forbids overwriting a stored entry, and slice 2 enforces that. Allowing expired codes to be reused would need its own ADR.
- **Purging, retention or a persistent store:** excluded by ADR 0003.
