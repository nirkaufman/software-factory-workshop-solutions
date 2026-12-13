---
name: intake
description: Pull one issue from the factory's GitHub tracker (wired by /wire) and compress it into a structured brief.md — the problem, what's explicit, and what the ticket leaves undecided. Use once /wire has wired a repo, to start the factory on a specific issue or the next open one.
argument-hint: [issue-number]
allowed-tools: Bash(gh *) Read Write
---

# Intake

## The factory's config

```!
cat .factory/config.json 2>/dev/null || echo "NO CONFIG"
```

If that says `NO CONFIG`, stop. Tell the user to run `/wire` first — intake has nothing to pull
from until a repo is wired. Otherwise read the config's `repo` field above; every `gh` call below
targets it, run by you with your own Bash tool, not as a block here (the repo value isn't known
until the block above runs, so it can't be hard-coded into this file).

## The issue

Argument was: `$0`

- **A number**: run `gh issue view <that number> --repo <repo from config> --json number,title,body,url` yourself.
- **Empty**: run `gh issue list --repo <repo from config> --json number,title,url --limit 10`
  yourself, pick the oldest one — the one that's been waiting longest — unless the user says
  otherwise, say which one and why in one line, then fetch its body with the command above.

If the fetch fails or the repo has no open issues, say so plainly and stop. Don't invent an issue.

## Compress, don't transcribe

A raw issue is not a brief. Read the body and write `brief.md` with these sections:

```markdown
# Brief — <issue title>

Source: <issue url>, #<number>

## The problem

<One or two sentences, in your own words, not copied from the issue — what is actually broken or
missing, and for whom.>

## What the issue makes explicit

<Bulleted. Only things the issue actually states. Don't add anything it doesn't say.>

## What the issue leaves undecided

<Bulleted. Read for the sentence hiding a decision — a word that could mean two things, a
"what happens to X afterward" with no answer, a constraint implied but not stated. Every brief
has at least one of these; if you can't find one, read the issue again.>
```

Do not propose answers to the open decisions here — that's `/decide`'s job, next. Intake's only
output is this file, and it stops the moment `brief.md` is written.
