# 2. A link is expired from its expiry instant onward: expired when now >= expires_at

Status: decided

## Context

The brief says "after it expires" doesn't say whether a request that arrives exactly at the expiry instant still redirects ("The boundary moment"). ADR 0001 already settled what "days" means (fixed 24-hour periods, so `expires_at = created_at + N × 24h`). What remains is the comparison at the edge, and without a decision the redirect check and its tests could each pick a different operator.

## Decision

- A link with `expires_at` set is **expired when `now >= expires_at`**, and live when `now < expires_at`. A link is valid over the half-open interval `[created_at, expires_at)`. At exactly `expires_at` it returns 410.
- Comparisons are made at millisecond precision in UTC, using the server's clock at the moment the redirect request is handled. Instants are not rounded to seconds or days.
- `expires_at = NULL` never expires (unchanged from ADR 0001).
- One predicate owns this rule (e.g. `isExpired(link, now)`), with `now` passed in so tests can hit the exact instant. Every place that needs to know whether a link is expired calls it. None of them repeats the comparison inline.

## Consequences

- A TTL of N days gives exactly N × 24 hours of working time, no more. Changing to `>` (one extra live millisecond) or adding a grace period would take a new ADR.
- Tests must cover three cases: `expires_at − 1ms` (redirects), `expires_at` exactly (410), and `expires_at + 1ms` (410).
- This ADR doesn't decide what happens to an expired link's data, which TTL values are valid, or whether expired codes can be reused. Those stay open in brief.md.
