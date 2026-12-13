# snipshort

A link shortener. Nothing here is in any code yet — there is no code yet. This file is the
policy the owner already knows, written down before the factory builds anything, so the agent
doesn't have to guess it or invent it later.

## Short codes

Six characters, lowercase letters and digits only (no `0`/`o` or `1`/`l` confusion — exclude
`0`, `o`, `1`, `l`, `i` from the alphabet). Generated, never chosen by the link's creator in v1.

## Expiry (not yet built — this is the policy for when it is)

No expiry set means the link never expires. This is the default, not a special case: most links
created so far have no expiry and that must keep working exactly as today once expiry exists.

A link past its expiry returns **410 Gone**, not 404. The distinction matters: 404 means "never
existed," 410 means "existed, don't look for it again." Any implementation that can't tell those
apart (for example, deleting expired rows outright) is wrong, even if it passes a quick test.

## What's still genuinely undecided

This file states policy the owner already knows. It does not resolve every open question —
things like exactly how expiry is stored, or whether an expired code can be reused, are real
decisions, not yet made, and belong in an ADR once `/decide` runs, not guessed at here.
