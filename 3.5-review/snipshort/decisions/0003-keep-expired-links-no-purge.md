# 3. Keep expired links in the store unchanged; never purge or soft-delete them

Status: decided

## Context

The brief lists keeping forever, purging (lazily or on a schedule) and soft-deleting as options for an expired link's data ("What happens to an expired link's data"). This matters because the issue requires HTTP 410 for an expired link. Once a record is purged, its code looks the same as one that never existed, which gets a 404. The store today is the in-memory `links` Map in `server.js`, so there is no database or retention cost that would make cleanup necessary.

## Decision

- An expired link's record stays in the store exactly as it was: `url`, `createdAt` and `expiresAt` are kept, and nothing is deleted or rewritten when the link expires.
- No sweeper, scheduled job or cleanup on read removes expired links. The redirect path only reads.
- There is no "deleted" or "expired" flag or status field. Whether a link has expired comes only from `isExpired(link, now)` (ADR 0002) applied to `expires_at` (ADR 0001). A stored flag would be a second source of truth.
- So `GET /:code` resolves as follows: if the code is not in the store, 404. If it is in the store and expired, 410. If it is in the store and live, redirect.

## Consequences

- 410 is served for an expired code for as long as the store holds the record. With the current in-memory store, that is until the process restarts.
- Adding purge, TTL-based eviction or soft-delete later would take a new ADR, because it changes expired codes from 410 to 404.
- The store grows with every link ever created, including expired ones. That is accepted while the store is in memory. If storage moves to a persistent backend and size becomes a problem, retention needs a new ADR.
- This ADR doesn't decide whether an expired code can be reused, but it does constrain that decision. Reusing a code would overwrite the retained record and lose its 410, so reuse needs its own ADR. Code generation must not quietly overwrite an existing entry, expired or not.
- Valid TTL values, changing expiry later, visibility to the creator and the 410 body stay open in brief.md.
