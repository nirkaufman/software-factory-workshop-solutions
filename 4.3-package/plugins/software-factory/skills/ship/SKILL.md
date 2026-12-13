---
name: ship
description: Deploy the reviewed project and close the loop on the real GitHub issue — thin by design, since it decides nothing /review hasn't already settled. Use once /review's verdict says ready for /ship.
argument-hint: []
allowed-tools: Bash Read Glob
---

# Ship

This is the thinnest skill in the factory, on purpose. It does not judge whether the work is
good — `/review` already did that. It moves the reviewed work to where it needs to be, and tells
the tracker it happened.

## Check review first

```!
test -f review.md && echo "FOUND" || echo "NO REVIEW"
```

If that said "NO REVIEW": stop. Tell the user `/review` hasn't run yet, and `/ship` won't deploy
work no one has checked.

If it said "FOUND", read `review.md`'s **Verdict** section. If it does not say the work is ready
to ship — it names a blocker, or says "not ready" — stop. Quote the exact line that stopped you
and tell the user to go back to `/decide` or `/build`, not `/ship`, to fix it. `/ship`'s only job
starts once a review has already said yes.

## Check the working tree is clean

```!
git status --porcelain
```

If this prints anything, stop. Uncommitted or untracked work (other than things already in
`.gitignore`) is `/build`'s job to commit, not `/ship`'s to deploy around. Tell the user what's
dirty and stop.

## Read the config, read-only

Read `.factory/config.json` for the repo, and `brief.md` for the issue number (`Source:` line).
Same convention as every other skill here: read these, never write them.

## Find a deploy step — don't invent one

Check, in this order, and stop at the first one that applies:

1. **`package.json` has a `scripts.deploy` entry.** Run it (`npm run deploy`, or the project's own
   package manager). This is the project's own deploy wiring — `/ship` just triggers it.
2. **No deploy script, but the current branch has a remote.** Run `git remote -v`. If one exists,
   push the current branch to it (`git push <remote> <branch>`). For a project with no separate
   hosting target, shipping means getting the reviewed commits to the shared repo everyone else
   reads — that's still a real deploy action, not a no-op.
3. **Neither exists.** Say so plainly: no `scripts.deploy` in `package.json`, and no git remote to
   push to. Name both things you checked. Stop here — don't guess at a deploy command and don't
   skip this step silently.

Capture whatever URL the deploy step itself prints (a Vercel URL, a GitHub compare link, whatever
the command returns). Never construct a URL that step didn't actually give you.

## Close the loop on the real issue

Once the deploy step succeeds:

1. Post a comment on the real issue (`gh issue comment <number> --repo <repo from config> --body
   "..."`) summarizing what shipped, in plain terms — not a commit-by-commit dump — and the URL
   from the deploy step, if there was one.
2. Close the issue: `gh issue close <number> --repo <repo from config>`.

## Say this, every time

State plainly, once: **"`/ship` is thin on purpose. It didn't decide this was done — `/review`
did. All `/ship` does is move what was already reviewed to where it needs to be, and tell the
tracker."**

Do nothing else. This skill doesn't re-run tests, doesn't touch `plan.md` or `decisions/`, and
never deploys work `/review` hasn't signed off on.
