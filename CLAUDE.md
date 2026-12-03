# F.I.V.E. HQ — instructions for Claude Code

This repo is F.I.V.E. HQ (Family · Innovation · Ventures · Enterprise): a personal + business home base. Its assistant is K.I.N. (Knowledge · Insight · Next-steps). Three things share the same data:

1. **Claude Code** (you) — the deep-work brain, driven by the slash commands below.
2. **The dashboard** — a Next.js app at the repo root (`app/`, `components/`, `lib/`) with the
   K.I.N. voice/text assistant. Run it with `npm run dev` → http://localhost:3000.
3. **The vault** — plain markdown files. The single source of truth on this computer.

In cloud mode (Supabase configured) the website also stores data in Supabase; `npm run sync`
merges Supabase ↔ `vault/` both ways. See `docs/` for the full explanation of every piece.

## Where the data lives

- `vault/` — the REAL data. Git-ignored. Never commit it, never copy it into tracked files.
- `vault.example/` — fictional demo data. Safe to publish. Same shape as `vault/`.

Always read and write `vault/`. If it doesn't exist, run `npm run vault:init` (demo data) or
`npm run vault:init -- --blank` (empty), tell the user once, then continue.

```
vault/
  inbox.md                      ← anything not yet filed
  assistant-log.jsonl              ← conversations with K.I.N. (one JSON object per line; read-only for you)
  reviews.md                    ← weekly review log
  personal/
    CONTEXT.md                  ← who/what personal mode covers, standing rules
    <category>/                 ← home, family, home-buying, credit-repair, kids-schedule, trips, ...
      CONTEXT.md                ← goals, facts, constraints for this category
      tasks.md                  ← open/closed tasks
      notes.md                  ← dated log, newest at bottom
      *.md                      ← optional extras (schedule.md, budget.md, ...) — not shown in the dashboard
  business/
    CONTEXT.md
    <category>/                 ← company, operations, ideas, finance, marketing, products, ...
```

New category = new folder with the same three files (`/new-category`). The dashboard picks it up automatically.
Folders starting with `_` or `.` are ignored by the dashboard.

## File formats (the dashboard and sync parse these — keep them exact)

- Task: `- [ ] Call lender about rate lock @due(2026-12-15)` — `@due(...)` optional. Done = `- [x]`.
- Note: `- 2026-12-02 — Short dated entry in plain language.` (em dash, ISO date, one line)
- `CONTEXT.md`: first line `# Title`, then a blank line, then `> one-line summary`, then free markdown.
- Only append to `tasks.md` / `notes.md`; edit a line only to tick a box or fix a due date.

## Modes

Two modes: **personal** and **business**. When a slash command or the user sets a mode, stay
inside it: read that mode's `CONTEXT.md` first, then the category's files. Do not pull personal
details into business work or vice versa unless asked (e.g. "how does the business affect my
mortgage application?").

## Working rules

1. Read before you answer. For any question about a category, read its `CONTEXT.md`,
   `tasks.md` and the last ~20 lines of `notes.md` before replying.
2. Write things down. When a decision, date, number or next step comes up, append it to
   the right `notes.md` / `tasks.md` and tell the user in one line what you filed.
3. Never invent facts about the user, their family, or their finances. If something is
   missing, ask once, then file the answer.
4. Privacy: never copy `vault/` content into tracked files (README, docs, examples, code,
   commits, commit messages, PR text). Never `git add` anything under `vault/`.
5. Money, credit, legal, and home-buying: give the facts and options, flag when a
   professional (lender, attorney, CPA, HUD-approved housing counselor) should weigh in.
6. Code work for a business product goes in that product's own repo. From here, produce plans
   and ready-to-paste prompts (`/cursor-prompt`), not code.
7. Code changes to THIS app are fine when asked. After changing it: `npm run typecheck`,
   update the matching page in `docs/`, and add/adjust the ⓘ text in `lib/glossary.ts`.
8. Prices shown to users come from `lib/pricing.ts`. If you change models or learn of a price change, update that table, `PRICES_CHECKED`, and `docs/14-costs.md` together. Never present an estimate as an exact bill.
9. Before sharing or publishing: `npm run make-template` builds a clean copy with no `vault/`
   and no `.env*`, and fails if it finds a word from `.template-blocklist`.

## Slash commands (in `.claude/commands/`)

| Command | What it does |
|---|---|
| `/personal [category]` | Switch to personal mode, load context, give a status snapshot |
| `/business [category]` | Same for business |
| `/talk <mode>/<category>` | Open a working conversation about one category |
| `/capture <anything>` | File a thought, task or date into the right place |
| `/brief [personal\|business]` | Today: overdue, due this week, inbox, top 3 |
| `/weekly-review` | Clear the inbox, close the week, set next week's priorities |
| `/new-category <mode>/<name>` | Scaffold a new category folder |
| `/cursor-prompt <goal>` | Turn a business goal into a prompt to paste into Cursor |
| `/sync` | Merge `vault/` with the cloud database (cloud mode only) |
