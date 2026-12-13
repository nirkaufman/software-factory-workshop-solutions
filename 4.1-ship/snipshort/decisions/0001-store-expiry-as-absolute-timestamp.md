# 1. Store link expiry as an absolute UTC timestamp, computed once at creation

Status: decided

## Context

The issue says a link's expiry is given as a TTL in days, but leaves open how it is stored (brief.md, "Storage of expiry"). The two options are storing the TTL with the creation time, or storing an absolute expiry instant. Every later question depends on this choice: the redirect check, purging, and changing expiry later.

## Decision

- Each link gets one nullable field, `expires_at`: an absolute instant in UTC.
- At creation with a TTL of N days, `expires_at = created_at + N × 24 hours`. A "day" is a fixed 24-hour period, not a calendar day in any timezone.
- A link created without a TTL has `expires_at = NULL`, and NULL means it never expires. Existing links get NULL, so their behaviour doesn't change.
- The TTL in days is input only. It is not stored.
- The redirect path decides whether a link has expired only by comparing the current UTC time with `expires_at`. It never works out expiry from `created_at`.

## Consequences

- There is no timezone or calendar-day expiry. Reintroducing it would take a new ADR.
- Code must not store a `ttl_days` column next to `expires_at`, or compute expiry on the fly from `created_at` anywhere. There is exactly one source of truth.
- Any later way to change expiry has to write `expires_at` directly. It cannot change a stored TTL, because none exists.
- This ADR leaves these questions open: whether the exact expiry instant counts as expired, which TTL values are valid, and what happens to an expired link's data. They stay in brief.md.
