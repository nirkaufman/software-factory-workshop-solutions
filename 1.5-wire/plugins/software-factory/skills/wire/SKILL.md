---
name: wire
description: Wire this software factory to a GitHub repo and its Issues, as the factory's context repo and issue tracker. Run once per project, before intake. Writes .factory/config.json, which every later factory skill (intake, decide, plan, build, review, ship) reads and never rewrites. Use when starting a new software-factory project, or to reconnect an existing one to a different repo.
argument-hint: [owner/repo]
allowed-tools: Bash(gh *) Read Write
model-can-execute: false
---

# Wire

## Check auth first

```!
gh auth status 2>&1 | head -3
```

If that didn't say "Logged in", stop. Tell the user to run `gh auth login`, then stop — don't
guess at a repo.

## Resolve the target repo

Argument was: `$0`

- **Given** (`owner/repo`): that's the target. Don't ask, don't look anything up.
- **Empty**: run `gh repo view --json nameWithOwner` yourself (your own Bash tool call, not this
  block) to find the current directory's GitHub remote. If that fails, ask the user for
  `owner/repo` and stop until they give one — don't invent a repo.

## Verify access

Run `gh repo view <the target you just resolved> --json nameWithOwner,url` yourself. If it
fails, say exactly what `gh` said and stop. Don't write a config for a repo you can't reach.

## Write the config

Write `.factory/config.json` in the current project, using the exact `nameWithOwner` that call
returned:

```json
{
  "repo": "<owner/repo, exactly as gh resolved it>",
  "tracker": "github-issues",
  "initializedAt": "<ISO 8601 timestamp, right now>"
}
```

If `.factory/config.json` already exists, show the user its current `repo` and ask whether to
overwrite it with the new one — don't silently replace an existing factory's wiring.

## Say this, every time

State plainly, once: **"This config is the factory's own read-only input from here on. `/intake`,
`/decide`, `/plan`, `/build`, `/review` and `/ship` all read `.factory/config.json`; none of them
rewrite it. Re-run `/wire` if you want to point this factory at a different repo."**

Do nothing else. This skill wires the factory; it does not pull issues, write briefs, or touch
any other file.
