# Your data — files, cloud, and formats

> Where everything is stored, the exact file formats, and how local and cloud stay in step.

## Local mode: the vault

When no Supabase keys are set, everything is plain markdown in `vault/`:

```
vault/
  inbox.md               things K.I.N. couldn't place
  assistant-log.jsonl       conversation history (one JSON line per message)
  reviews.md             weekly review log
  personal/
    CONTEXT.md           standing rules for the whole mode
    credit-repair/
      CONTEXT.md         # Title / > summary / goals, facts, rules
      tasks.md           - [ ] Dispute collection @due(2026-12-15)
      notes.md           - 2026-12-02 — Utilization is 34%.
  business/
    ...
```

Why plain files? You can open them in any editor, Claude Code edits them natively, they're easy to back up, and nothing locks you in.

- `vault/` is in `.gitignore`, so it never goes to GitHub with the code.
- `vault.example/` is the fictional demo data the template ships with.
- `settings.json` and `usage.jsonl` in the vault hold in-app settings and the usage log (local mode).
- To back up your vault, copy the folder, or make `vault/` its **own private** git repo (`cd vault && git init`).

### Formats (keep them exact; the app and sync parse them)

| File | Line format |
|---|---|
| `tasks.md` | `- [ ] Text @due(YYYY-MM-DD)` (due optional). Done: `- [x] …` |
| `notes.md`, `inbox.md` | `- YYYY-MM-DD — Text` (that's an em dash) |
| `CONTEXT.md` | `# Title`, blank line, `> one-line summary`, then any markdown |

Other `.md` files inside a category folder (like `budget.md`) are fine. Claude Code can use them, but the dashboard doesn't show them.

## Cloud mode: Supabase

Set `NEXT_PUBLIC_SUPABASE_URL` and a publishable (or anon) key — Vercel's Supabase connection does this for you — and the website switches to the database. Tables (created by `supabase/migrations/0001_five_hq.sql`):

| Table | Holds |
|---|---|
| `workspaces` | One F.I.V.E. HQ. Each new user gets one, with starter categories. |
| `workspace_members` | Who can access a workspace, which **modes** they see, and whether they can edit. |
| `workspace_invites` | Pending invitations by email. |
| `categories` | Title, summary, context per category (a hidden `_mode` row holds each mode's CONTEXT). |
| `tasks`, `notes`, `inbox` | Same as the files. |
| `messages` | Chats with K.I.N. **Private to each person.** |
| `usage` | Token counts and estimated cost per K.I.N. reply (powers Settings → Usage). |
| `workspaces.settings` | In-app settings: model, web search, name, time zone. |

**Row Level Security** is on for every table: the database itself refuses to show a row to anyone who isn't a member with access to that mode. This is enforced by Supabase, not just the website.

## Keeping files and cloud in step: `npm run sync`

Run on your computer (needs the Supabase URL, service-role key and workspace id in `.env.sync`, see **Deploy**):

- New tasks/notes/categories on either side are copied to the other.
- A task ticked **done** on either side becomes done on both.
- `CONTEXT.md` files on your computer win (that's where you or Claude Code edit context).
- **Deletions don't sync.** Delete on both sides, or just tick the task done.

Use it before and after Claude Code sessions (`/sync`).

## The Inbox

When K.I.N. truly can't tell where something goes, it lands in the Inbox rather than the wrong place. `/weekly-review` in Claude Code walks you through sorting it.

## Backup and starting over

**Backup:** Settings → **Download backup (.json)** saves everything you can see: areas, context, tasks, notes, Inbox, trackers and a list of your saved files. The photos and PDFs themselves aren't inside it; open and save any you want to keep.

**Start over** (owner only): Settings → **Start over…**. Pick one:

| Choice | Areas | Everything else |
|---|---|---|
| **Keep my areas** | Stay, with their names, descriptions and Context | Cleared |
| **Brand-new setup** | All removed, including ones you added; the 11 starter areas come back | Cleared |

- **Cleared either way:** tasks, notes, trackers (bills, countdowns, disputes, checklists, ideas), saved photos and files, the Inbox, and everyone's conversations with K.I.N.
- **Never touched:** logins, the people you share with and their access, settings (model, name, time zone, voice, demo link) and the cost history.
- You confirm by typing **START OVER**. **It can't be undone**, so download a backup first.
- Not available in demo mode, and only the owner sees it.
