# Customize it

> Common changes and exactly where to make them.

| I want to… | Do this |
|---|---|
| Rename the assistant | `NEXT_PUBLIC_ASSISTANT_NAME=NOVA` in `.env.local` / Vercel (dotted acronyms like `K.I.N.` are spoken as a word) |
| Rename the site | Search the project for `F.I.V.E. HQ` (top bar in `app/layout.tsx`, page title, docs, `lib/glossary.ts`) |
| Change what it calls me | `NEXT_PUBLIC_OWNER_NAME` |
| Change its personality or filing rules | Edit `systemPrompt()` in `lib/assistant/brain.ts` |
| Make it cheaper / smarter | **Settings → K.I.N.'s brain** → pick Haiku (cheapest, default), Sonnet or Opus. Prices for each are shown right there. |
| Update prices after a provider changes them | Edit the table and `PRICES_CHECKED` in `lib/pricing.ts`. |
| Change its voice | Settings → Voice, or add ElevenLabs keys |
| Add a category | Sidebar "+ New category", tell K.I.N. "start tracking X", `/new-category`, or `npm run new-category` |
| Remove a category | Delete its folder in `vault/` (and the row in Supabase if you use cloud) |
| Give a category memory | Fill in its `CONTEXT.md`: goals, key facts, rules. K.I.N. reads it every time. |
| Change colors | Variables at the top of `app/globals.css`: `--pink`, `--orange`, `--aqua`, `--grad` (Business/home accents), `--grad-cool` (Personal). The sky is the `body` background; the palm silhouettes are the SVG in `app/layout.tsx`. |
| Change fonts | `--display` (headings, currently Anton) and `--sans` (body, Inter) in `app/globals.css`; the font packages are imported at the top of `app/layout.tsx`. |
| Change K.I.N.'s look | `components/KinStar.tsx`: colors, particle counts, star size and flare behavior are in the drawing loop, commented by stage. |
| Change the Command Center | `components/CommandCenter.tsx` (layout) and `lib/dashboard.ts` (what data it shows). Quick-action prompts are the `QUICK` list at the top. |
| Change an ⓘ text | `lib/glossary.ts` |
| Add a doc page | New file in `docs/`, e.g. `13-my-topic.md` starting with `# Title` and `> summary` |
| Add a slash command | New file in `.claude/commands/`, e.g. `budget.md`. Write what Claude should do in plain English; `$ARGUMENTS` is whatever you type after the command. |
| Change starter categories for new cloud users | The `insert into categories` list in `supabase/migrations/0001_five_hq.sql` (re-run that function in the SQL editor) |

## Asking Cursor or Claude Code to change the app

Open the project and say what you want. `CLAUDE.md` tells Claude Code to type-check, update the matching doc page, and keep the ⓘ texts in sync after code changes. Example:

> "Add a 'Budget' section to category pages that reads vault/<mode>/<category>/budget.md and shows it as a table. Update the docs and add an ⓘ for it."
