# Dashboard

> The screens, what every part means, and how to use them day to day.

## Top bar

- **Tabs: Command Center · Personal · Business** — Command Center is the home screen. Personal and Business show that side's categories. Personal uses aqua-to-violet accents and Business uses pink-to-orange, so you always know where you are.
- **Local / Cloud badge** — where your data is stored. Local = files in `vault/`. Cloud = Supabase.
- **🔍 Search** — finds anything you've saved (see Trackers & search).
- **♪ Music** — soft R&B lofi in the background (see below).
- **Docs** — this documentation. **Settings** — setup status, voice, sharing.

## Command Center (home, `/`)

The main entry point. K.I.N. sits in the middle; everything important is around it.

| Area | What it shows |
|---|---|
| **K.I.N. Core** (center) | The live star visual (see the K.I.N. page), the current state (Listening / Thinking / Speaking / Idle), K.I.N.'s latest reply as a caption, and the big talk bar: mic, text box, Send, Voice replies, Hands-free. **Test visual** opens the state buttons, simulated voice and live-mic test right on the core. |
| **Conversation** (under the core) | The running chat, with chips for everything K.I.N. filed. |
| **Clock + On-track gauge** (left) | Live date and time. The gauge is the share of open tasks that are *not* overdue. Tiles: open, overdue, due today, this week, inbox, and whether K.I.N.'s brain is online. |
| **Coming up** | Next dated tasks across both sides (aqua dates = Personal, pink = Business). |
| **Alerts** | Overdue tasks, Inbox items to sort (**Sort** asks K.I.N. to do it), setup problems such as a missing API key. |
| **Active tasks** (right) | The most urgent open tasks: overdue first, then soonest, then undated. Tick to complete. |
| **Quick actions** | One tap asks K.I.N.: *Brief me*, *What's overdue?*, *Plan my week*, *Sort my inbox*. *Capture an idea* pre-fills "Idea: ". *Visual lab* opens the full star test page. |
| **Areas** | Every Personal and Business category with open counts (red count = something overdue). |
| **Latest notes** | The newest notes from any category. |

On a phone the K.I.N. Core comes first, then everything else stacks below.

## Mode overview (e.g. `/personal`)

- **Stats** — open tasks, overdue, due in the next 7 days, across the whole mode.
- **K.I.N. panel** — talk or type. See the K.I.N. page.
- **Coming up** — every task due in the next week (and anything overdue), soonest first.
- **Category cards** — one per category with its open/overdue counts. Click to open.

## Category page (e.g. `/personal/credit-repair`)

| Section | What it shows | How to change it |
|---|---|---|
| **Tasks** | Open tasks, soonest due first. Red = overdue, amber = this week. "Show done" reveals finished ones. | Tick the box, use the add box, or tell K.I.N. |
| **Notes** | Dated log, newest at the bottom. Shows the last 8 (click to see all). | Add box, or tell K.I.N. |
| **Context** | Goals, key facts and rules for this area. K.I.N. reads this before answering. | Edit `vault/<mode>/<category>/CONTEXT.md` (or ask Claude Code with `/talk`). |
| **Conversation history** | Your past chats with K.I.N. that were about this category. | Automatic. |
| **K.I.N. (side panel)** | Same assistant, but it knows you're looking at this category and leans toward filing things here when you're vague. | Just talk. |

## New panels

- **Countdowns** (left) and **Money snapshot** (right). See **Trackers, family board and search**.
- **Alerts** now also cover credit disputes past 30 days, bills due within 3 days, and bills that went up.
- **Quick actions:** *Weekly review* and *Family board*.
- **Category pages** show a Checklist, Credit disputes, Bills or Idea scorecard when they fit that area.

## Install as an app

**Settings → Install as an app**:
- **Android, Chrome and Edge:** one tap.
- **iPhone/iPad:** Safari → Share → **Add to Home Screen**.

You get an icon that opens full screen. Long-press it for shortcuts: Talk to K.I.N., Family board, Search. On iPhone the installed app keeps its **own sign-in**, separate from Safari, so sign in there once with your **password**. Email links open in the browser, not the app.

## Files (on each category page)

Photos, screenshots, PDFs and text files you attached when talking to K.I.N. are kept here with K.I.N.'s one-line summary. Tap a name to open it.

## Background music (♪)

Music **plays softly every time you open the site**. Tap **♪** for **Stop/Play** and volume. **Stop** lasts until you leave; next visit it plays again. It's soft R&B lofi (electric-piano chords, round bass, lazy swung drums, vinyl crackle) made **live in your browser** by code, so it's original, royalty-free, needs no account or streaming, and uses almost no data.

- **Volume** slider, kept low by design and remembered on that device.
- **It quiets itself** while you talk to K.I.N. (so the mic hears you, not the music) and dips while K.I.N. speaks.
- **Why it may wait for a tap:** every major browser blocks sound until a visitor taps, clicks or presses a key on the page (to stop noisy ads). So music starts right away where the browser allows it, and otherwise on your first tap anywhere. The ♪ button pulses while it's waiting.
- On **iPhone**, turn off silent mode to hear it. Phones pause web audio when the screen locks or you switch apps; tap ♪ → Play to resume.

## Sidebar

Lists every category in the current mode. The number is open tasks; a **red** number means some are overdue. **+ New category** creates one (name + one-line description).

## The ⓘ buttons

Every ⓘ opens a one- or two-sentence meaning with a "Read more" link to the right doc. All of them are listed on the **Glossary** page. The text lives in `lib/glossary.ts`, so it is easy to edit.

## Phone use

The layout adapts to small screens: the sidebar becomes a scrolling row and the assistant goes full width. Add the site to your home screen for an app-like icon.
