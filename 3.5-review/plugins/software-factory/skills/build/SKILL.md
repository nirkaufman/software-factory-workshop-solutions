---
name: build
description: Execute plan.md one slice at a time, committing after each. With a slice number, run that one slice isolated in a worktree instead — pulling the real GitHub issue again and commenting back on it once it's done — then merge it back. Use after /plan has produced an approved plan.md.
argument-hint: [slice-number]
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

## Argument was: `$0`

### Empty — sequential mode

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

### A number — isolated-slice mode

Treat slice `$0` as the independent one, built in isolation so a risky change can't trample a
working app. If slice `$0` is already committed, stop and say so — don't rebuild it.

1. Create a git worktree for it: a new branch off the current one, checked out into its own
   directory, so the main working copy is untouched while this slice is built.
2. In the worktree, re-fetch the real issue this whole factory run is based on. Its number is on
   `brief.md`'s `Source:` line — not `$0`, which is a slice number, not an issue number:
   `gh issue view <issue number from brief.md> --repo <repo from .factory/config.json>` — and
   confirm the slice you're about to build still matches what the issue (and the brief and ADRs
   built from it) actually asked for. This is a real pull from the tracker, not a re-read of
   `brief.md`'s cached copy.
3. Implement the slice, run the tests, commit it in the worktree with the same `Slice N: ...`
   message convention.
4. Merge the worktree's branch back into the branch you started from, then remove the worktree.
   Say out loud that the merge happened and the worktree is gone — isolation during the risky
   part, not forever.
5. Comment on that same issue (the number from `brief.md`, never `$0`) with
   `gh issue comment <issue number> --repo <repo> --body "..."`,
   summarizing what this slice actually did, so the tracker reflects real progress, not just the
   factory's own files.

Stop once the slice is merged and the issue comment is posted. `/review` runs next, against
everything `/build` has committed so far — not just this one slice.
