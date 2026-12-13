---
name: build
description: Execute plan.md one slice at a time, committing after each. Use after /plan has produced an approved plan.md.
argument-hint: []
allowed-tools: Bash Read Write Edit Glob Grep
---

# Build

## Read before building

```!
test -f plan.md && echo "plan.md found" || echo "NO PLAN"
```

If that says `NO PLAN`, stop and say to run `/plan` first. Otherwise read `plan.md` yourself —
every slice, in order — and read every file in `decisions/`, in number order. This skill is
**read-only on both**: it never edits a slice's description or an ADR, it only executes what they
already say. If the code on disk contradicts an ADR's "Consequences" (something the ADR said must
not happen), stop and say so rather than building on top of it.

Also check `git log --oneline` for commits already titled `Slice N: ...` — those slices are done;
don't redo them.

## Sequential mode

Execute the plan's slices in order, starting from the first one not already committed. For each
slice:

1. Make the change the slice describes.
2. Run the project's tests. If they fail, stop — don't commit broken code, and don't silently
   move to the next slice.
3. Commit with the message `Slice N: <slice's short title>`.
4. Say which slice just landed and which is next, then continue to it. Stop after the last slice,
   or when told to stop after however many the room has time for.

Each slice must leave the app in a working state — that's why it can be committed on its own. If
a slice as written can't be done in one working step, say so rather than forcing a broken commit.

Stop once the last slice is committed. `/review` runs next, against everything `/build` has
committed.
