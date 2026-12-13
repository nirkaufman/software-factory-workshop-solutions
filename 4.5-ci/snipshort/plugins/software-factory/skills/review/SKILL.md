---
name: review
description: Check what /build actually committed against plan.md and every ADR in decisions/, then (if Playwright MCP is connected) drive the real app to confirm it behaves, not just that it compiles. Writes review.md. Use once /build has committed at least one slice.
argument-hint: []
allowed-tools: Bash Read Write Glob Grep mcp__playwright
---

# Review

## Read before reviewing

```!
test -f plan.md && echo "plan.md found" || echo "NO PLAN"
```

If that says `NO PLAN`, stop and say to run `/plan` first. Otherwise read `plan.md` (every slice)
and every file in `decisions/`, in number order. **This skill is read-only on both** — a review
that finds a problem never edits the plan or an ADR itself; it reports the problem.

Then look at what `/build` actually did: `git log --oneline` for `Slice N: ...` commits, and the
real diff of each (`git show <commit>`). The review is of the *committed* code, not of what the
plan merely describes.

## Two checks, both required

**1. Against the plan.** For each slice already committed: does the diff actually do what the
slice says? Flag anything the commit does that the slice didn't ask for, and anything the slice
asked for that the diff doesn't actually do.

**2. Against the decisions.** For each ADR: re-read its "Consequences" — the things it says must
not happen. Check the actual code for each one specifically (don't just check that the "Decision"
was implemented; the consequences are often the easier place for a build to quietly drift). Name
the exact file and line for anything that looks like it violates a consequence.

## A third check, only if it's there

```!
claude mcp list 2>&1 | grep -i playwright || echo "NO PLAYWRIGHT"
```

If Playwright MCP is connected, use it to actually drive the running app through one real
scenario per slice that changed externally-visible behaviour — don't just read the diff, watch it
happen: start the app, create a link, confirm it redirects, then (where the plan includes expiry)
confirm an expired one returns the right status. This is the behavioural check a diff alone can't
give you. If Playwright isn't connected (`NO PLAYWRIGHT` above), say so plainly and that this
check was skipped — don't fail the whole review over a missing optional tool, and don't fake
having run it.

## Write `review.md`

```markdown
# Review — <brief's issue title>

## Against the plan

<Per slice: matches / doesn't match, and why.>

## Against the decisions

<Per ADR: upheld / a specific consequence looks violated, with file and line.>

## Behaviour (Playwright MCP)

<What was actually driven and observed, or "skipped — Playwright MCP not connected.">

## Verdict

<Ready for /ship, or what has to be fixed first — specific enough that it's clear who fixes what.>
```

Stop once `review.md` is written. Fixing anything it finds is not this skill's job — that's a new
`/build` pass, or in the worst case a new `/decide` if the ADR itself was wrong.
