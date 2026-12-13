# 4. A TTL must be a whole number of days from 1 to 365; anything else is rejected with 400

Status: decided

## Context

The brief says nothing about whether 0, negative, fractional or very large TTLs are allowed, whether there is a maximum, or what error an invalid value gets ("Valid TTL values"). Each of these needs an answer: a TTL of 0 or less would create a link that is already expired under ADR 0002, a fraction raises the question of partial days, and a huge value can push `created_at + N × 24h` past the range a JavaScript `Date` can hold (ADR 0001).

## Decision

- The TTL is the optional request body field `ttlDays` on `POST /links`. It uses camelCase to match the existing JSON (`createdAt`).
- If `ttlDays` is missing or `null`, the link never expires (`expiresAt = null`, ADR 0001).
- If it is present, it must be a JSON number that is an integer with `1 <= ttlDays <= 365`. That is the whole rule.
- Anything else is invalid and is never coerced or clamped. That covers `0`, negatives, fractions such as `1.5`, values over 365, numeric strings such as `"7"`, booleans, `NaN` and `Infinity`.
- An invalid `ttlDays` gets `400` with the same JSON shape the endpoint already uses, `{ "error": "ttlDays must be an integer from 1 to 365" }`. No link is created and no code is generated or stored.
- Validation happens before code generation, next to the existing `url` check. If `url` is also missing, the `url` error is the one returned.

## Consequences

- No link is ever created already expired, and expiry is always a whole number of 24-hour days. Allowing fractional or sub-day TTLs would take a new ADR.
- 365 is the maximum. Raising it later is backward-compatible. Lowering it would break clients and would take a new ADR.
- Clients that send a string must send a number instead. The server doesn't parse `"7"`.
- The 365-day cap keeps `expiresAt` far inside the `Date` range, so the expiry computation needs no overflow handling.
- Short-code reuse, changing expiry later, visibility to the creator and the 410 body stay open in brief.md.
