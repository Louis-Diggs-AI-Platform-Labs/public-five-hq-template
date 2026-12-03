# Code map — every file explained

> What each folder and file does, so you (or Cursor) know exactly where to make a change.

## Top level

| Path | What it is |
|---|---|
| `CLAUDE.md` | Instructions Claude Code reads first: structure, formats, rules, commands. |
| `.claude/commands/*.md` | The slash commands (`/brief`, `/capture`, …). Each file is a plain-English prompt. |
| `.claude/settings.json` | What Claude Code may do without asking (edit `vault/`, run sync) and what it may never do (read `.env`, commit `vault/`). |
| `vault/` | **Your private data.** Git-ignored. |
| `vault.example/` | Fictional demo data that ships with the template. |
| `docs/` | These docs. Shown in the app at `/docs`. Number prefix = order. |
| `supabase/migrations/*.sql` | Database scripts, run in order by `/setup` (or pasted by hand). `0001` = tables + security; `0002` = closed sign-ups, settings, usage log. |
| `scripts/` | Command-line helpers (below). |
| `.env.example` | Every setting, explained. Copy to `.env.local`. |
| `middleware.ts` | Runs before every request: the optional demo access code, and the login check in cloud mode. |
| `next.config.mjs` | Makes sure `docs/` and `vault.example/` ship with the site on Vercel. |

## `app/` — pages and API (Next.js App Router)

| Path | What it does |
|---|---|
| `layout.tsx` | The frame on every page: top bar, mode switch, Local/Cloud badge, Docs/Settings links. |
| `globals.css` | All styling: the sunny daytime theme. Colors and fonts are variables at the top. |
| `page.tsx` | `/` → the **Command Center** (home). |
| `setup/page.tsx` | `/setup` → first-run setup: connect database, install tables, create the owner's login, add the Claude key. |
| `lab/page.tsx` | `/lab` → the K.I.N. visual lab (state buttons, simulated voice, live mic). |
| `[mode]/layout.tsx` | Sidebar with the mode's categories + "New category". |
| `[mode]/page.tsx` | Mode overview: stats, K.I.N., Coming up, category cards. |
| `[mode]/[category]/page.tsx` | Category page: tasks, notes, context, history, side K.I.N. |
| `docs/…` | The documentation area and glossary page. |
| `settings/page.tsx` | Setup status, voice, sharing, workspace switcher. |
| `login/`, `auth/callback/`, `auth/signout/` | Sign in (password or email link), and sign out on this device. |
| `unlock/` | Access-code page for a protected demo. |
| `api/assistant` | **The assistant.** POST a message → reply + filed items. GET → conversation history. |
| `api/tasks`, `api/notes`, `api/categories` | Add / tick off tasks, add notes, create categories. |
| `api/share`, `api/workspace` | Invite/remove people; switch workspace (cloud). |
| `api/tts` | Optional ElevenLabs voice (logs characters for usage). |
| `api/setup` | Setup status, one-click database install, owner login creation (only while no owner exists). |
| `api/settings` | In-app settings (model, web search, name, time zone) and this month's usage. |
| `api/people` | Owner-only: add a person with a password, reset passwords, list people. |
| `api/export` | Download a backup of everything you can see. |
| `api/files/[id]` | Opens a saved attachment after checking access (60-second signed link in cloud mode). |
| `api/email` | "Email me": GET says if email is set up for you; POST sends a reply to your inbox (Resend). |
| `api/cron/brief` | Daily brief email, called once a day by Vercel (`vercel.json`), protected by `CRON_SECRET`. No AI cost. |
| `api/items` | Trackers: add / update / remove bills, countdowns, disputes, checklist steps, ideas; start a checklist from a template. |
| `api/reset` | Start over (owner only): clears content; keeps logins, people, settings, costs. |
| `api/undo` | Reverses what one K.I.N. reply filed (permission-checked). |
| `api/search`, `search/` | Search everything you can see. |
| `board/` | The read-only family board. |
| `demo/`, `demo/exit` | Start (owner hand-off or demo link) and leave demo mode. |
| `manifest.ts` | Makes the site installable as an app (icons in `public/icons`). |
| `api/unlock` | Checks the demo access code. |

## `components/` — pieces of the screen

| File | What it is |
|---|---|
| `CommandCenter.tsx` | The home screen: K.I.N. Core in the middle, clock/gauge, coming up, alerts, active tasks, quick actions, areas, latest notes. |
| `KinStar.tsx` | **K.I.N.'s star visual**: one self-contained canvas component (idle dust → nebula → collapse → star), with optional test controls. |
| `useKin.ts` | The K.I.N. "brain" in the browser: conversation, mic, voice, current state, and the live sound level for the star. |
| `KinParts.tsx` | Shared chat log and talk bar used by the Command Center and side panels. |
| `Assistant.tsx` | Compact K.I.N. side panel (category and mode pages) with a mini star. |
| `voice.ts` | Speech-to-text, text-to-speech (browser or ElevenLabs), and the live loudness levels (mic and K.I.N.'s voice) that drive the star. |
| `InfoTip.tsx` | The ⓘ button; the popup is drawn on top of the page (portal) so it's never hidden behind panels. |
| `prepareFiles.ts` | Readies attachments in the browser: shrinks photos, makes thumbnails, checks types and sizes. |
| `FileList.tsx` | The Files list on category pages. |
| `Trackers.tsx` | Countdowns, Money snapshot, Bills, Credit disputes, Checklist and Idea scorecard panels. |
| `FamilyBoard.tsx`, `SearchBox.tsx`, `InstallApp.tsx`, `DemoSettings.tsx` | Family board, search box, install button, demo controls. |
| `lofi.ts`, `MusicToggle.tsx` | The generated R&B lofi music engine and the ♪ top-bar control. |
| `ModeSwitch.tsx` | Personal / Business pills. |
| `TaskList.tsx`, `NoteList.tsx` | Task checkboxes + add form; notes log + add form. |
| `NewCategory.tsx` | Sidebar "+ New category" form. |
| `Markdown.tsx` | Renders CONTEXT and docs (blocks raw HTML for safety). |
| `SetupWizard.tsx` | The step-by-step setup screen. |
| `BrainSettings.tsx` | Settings → K.I.N.'s brain: model, web search, prices, monthly usage and cost. |
| `PeoplePanel.tsx` | Settings → People: add/reset/remove people. |
| `CostFacts.tsx` | The "what this costs" table shown in Setup and Settings. |
| `LoginForm.tsx`, `PasswordForm.tsx`, `SignOut.tsx` | Sign-in, change password, sign out. |
| `SharePanel.tsx`, `WorkspaceSwitcher.tsx`, `VoiceSettings.tsx`, `SideLink.tsx` | Settings and navigation pieces (SharePanel is the fallback when the server key is missing). |

## `lib/` — the logic

| File | What it does |
|---|---|
| `config.ts` | Reads every setting from environment variables. Decides local vs cloud. |
| `glossary.ts` | All ⓘ texts. |
| `dashboard.ts` | Gathers everything the Command Center shows in one pass. |
| `pricing.ts` | **Published Claude prices** and the cost estimate. Update the table and `PRICES_CHECKED` when prices change. |
| `settings.ts` | In-app settings and their defaults. |
| `usage.ts` | Adds up usage for Settings. |
| `setup.ts` | Setup status, running database migrations, creating the owner. |
| `supabase/admin.ts` | Server-only full-access client, used only by setup and owner actions. |
| `docs.ts` | Loads `docs/*.md`. |
| `vault-format.ts` | Reads/writes the task, note and CONTEXT formats. |
| `store/types.ts` | The `Store` interface: the one set of functions every screen and the assistant use. |
| `store/file.ts` | Store for **local mode** (markdown files). |
| `store/supabase.ts` | Store for **cloud mode** (database), including workspaces and per-mode access. |
| `store/index.ts` | Picks the right store. |
| `assistant/brain.ts` | **K.I.N.'s brain**: builds the context, the instructions, calls Claude, validates and carries out the filing actions, saves history. |
| `assistant/fallback.ts` | Offline keyword filing when there's no API key. |
| `api.ts`, `cookies.ts`, `supabase/server.ts` | Small shared helpers. |

Also in `lib/`: `items.ts` (tracker types and the math: money snapshot, dispute dates, idea score, checklist templates), `undo.ts`, `demo.ts` (demo copies, signed demo cookie), `files.ts` (attachment limits and allowed types), `email.ts` (Resend sending and who may receive).

## `scripts/`

| Command | File | What it does |
|---|---|---|
| `npm run vault:init` | `init-vault.mjs` | Creates `vault/` (demo data, or `-- --blank`). |
| `npm run new-category -- personal/car "Car" "…"` | `new-category.mjs` | Creates a category folder. |
| `npm run sync` | `sync.mjs` | Two-way merge `vault/` ↔ Supabase. |
| `npm run make-template` | `make-template.mjs` | Clean public copy + privacy scan. |
