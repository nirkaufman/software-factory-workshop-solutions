---
name: decide
description: Record one architectural decision as a short ADR in decisions/ — a choice, the reason, and what it rules out. Use after /intake, once brief.md names an open question that needs settling before /plan can produce a real plan.
argument-hint: [which open question]
allowed-tools: Read Write Glob
---

# Decide

## Read before deciding

```!
test -f brief.md && echo "brief.md found" || echo "NO BRIEF"
```

If that says `NO BRIEF`, stop and say to run `/intake` first — there is nothing to decide about
yet. Otherwise read `brief.md` yourself, in particular "What the issue leaves undecided."

Also list any files already in `decisions/` and read them, so you don't re-decide something
already settled, and so new ADRs can reference earlier ones instead of repeating them.

## Pick the question

Argument was: `$0`

- **Named**: decide that one open question from the brief.
- **Empty**: pick the single open question that most blocks a plan — the one where, if left
  unanswered, `/plan` would have to guess or stall. Say which you picked and why, in one line.

Don't try to settle every open question in one pass. One ADR, one decision. Leave the rest in
`brief.md` for a later `/decide` run.

## Write the ADR

An ADR is a decision plus the reason it was made this way, not a design document. Create
`decisions/` if it doesn't exist. Number the file after however many ADRs already exist there
(`0001-<slug>.md`, `0002-<slug>.md`, ...). Write:

```markdown
# <N>. <Decision, stated as a short sentence, not a question>

Status: decided

## Context

<One or two sentences: what in the brief made this a decision rather than an obvious default.>

## Decision

<The actual choice. Specific enough that /plan can act on it without asking again.>

## Consequences

<What this rules out or commits to — the thing a later reader must not quietly undo.>
```

## Say the rule out loud

State plainly, every time: from here on this ADR is **read-only**. `/plan`, `/build` and `/review`
all read `decisions/`; nothing downstream edits an ADR. If this decision turns out wrong later,
the fix is a new ADR that supersedes it, not an edit to this file.

Stop once the ADR file is written. Don't start writing a plan here — that's `/plan`'s job, next.
