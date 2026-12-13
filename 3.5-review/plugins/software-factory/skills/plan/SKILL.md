---
name: plan
description: Turn brief.md and decisions/ into an implementation plan for the current open question, using Plan Mode so the approach is seen and approved before any code changes. Use once /decide has settled the decisions a build needs; never invents a decision itself.
argument-hint: []
allowed-tools: Read Glob Grep Write
---

# Plan

## Read, don't decide

```!
test -f brief.md && echo "brief.md found" || echo "NO BRIEF"
```

If that says `NO BRIEF`, stop and say to run `/intake` first. Otherwise read `brief.md` yourself,
and read every file in `decisions/` — in number order, so a later ADR that supersedes an earlier
one is read last and wins. Also look at the actual code the plan will touch: this skill plans
against the real repo, not just the brief.

**This skill is read-only on `brief.md` and `decisions/`.** It never writes an ADR and never adds
a new "undecided" item to the brief. If the plan runs into an open question that `decisions/`
doesn't cover, stop and say plainly that it needs a `/decide` pass first — naming the question —
rather than guessing or quietly picking an answer yourself.

## Enter Plan Mode

Once brief.md and every decision are read, use Claude Code's own Plan Mode to work out the
implementation: what files change, in what order, and why each step depends on the decisions
just read. Say explicitly, for each step, which ADR (by number) it follows, so a reviewer can
trace every line of the plan back to a decision rather than to a guess made in the moment.

Keep the plan sliceable: small steps that each leave the app in a working state, because `/build`
will commit one slice at a time. A step that can't be committed on its own is too big — split it.

Present the plan through Plan Mode's own approval step before anything is written to disk. Only
once it is approved, write it to `plan.md`:

```markdown
# Plan — <brief's issue title>

Decisions this plan follows: <ADR numbers>

## Slices

1. <short title> — <what changes, which files> — follows ADR <n>
2. ...

## Out of scope

<What this plan deliberately does not do, and why — usually an open question still in brief.md
that a later /decide + /plan round should cover, not this one.>
```

Stop once `plan.md` is written and approved. `/build` reads it next; nothing here executes a
single line of the plan.
