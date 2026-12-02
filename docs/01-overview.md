# Overview — what this is

> The big picture: what the names mean, the three parts, and how they fit together.

## The names

- **F.I.V.E. HQ** — **F**amily · **I**nnovation · **V**entures · **E**nterprise. One home base for family life and business.
- **K.I.N.** — **K**nowledge · **I**nsight · **N**ext-steps. The assistant you talk to. "Kin" also means family.

**In one line:** one place for home and business, with an assistant you just talk to while it keeps everything organized.

F.I.V.E. HQ is your **personal + business home base**. You talk to it (by voice or by typing), it sorts what you say into the right place, and everything stays organized in one spot you can see at a glance.

## The three parts

| Part | What it is | When you use it |
|---|---|---|
| **Dashboard** | This website. It opens on the **Command Center**, with K.I.N. in the middle and your key info around it. **Personal** and **Business** tabs show every category, task, note and history. | Daily: check what's due, tick things off. |
| **K.I.N.** | The assistant built into the dashboard, drawn as a star being born that reacts as it listens, thinks and speaks. Talk or type about anything; it answers and files things for you, in text and voice. | Any time a thought, task, idea or question comes up. |
| **Claude Code** | Anthropic's AI agent, run from Cursor or a terminal inside this project. Uses slash commands like `/brief` and `/capture`. | Deeper sessions: planning, weekly reviews, writing Cursor prompts for your products. |

All three work on the **same data**, so nothing gets out of sync.

## How the data flows

```
           you (voice / text)
                  │
                  ▼
   ┌──────────────────────────────┐        ┌─────────────────────┐
   │  Dashboard + K.I.N.    │◀──────▶│  Claude (AI model)  │
   │  (Next.js website)           │        │  answers + routes   │
   └──────────────┬───────────────┘        └─────────────────────┘
                  │ reads / writes
      ┌───────────┴───────────┐
      ▼                       ▼
  LOCAL MODE              CLOUD MODE
  vault/ markdown files   Supabase database
  (on your computer)      (logins, any device, sharing)
      ▲                       ▲
      │                       │   npm run sync
      └──── Claude Code ──────┘   keeps the two in step
```

- **Local mode** (default): your data is plain text files in `vault/`. No accounts, no database. Claude Code reads and edits the same files.
- **Cloud mode**: once you add Supabase keys, the website stores data in a database so you can log in from your phone and share with other people. `npm run sync` copies changes between the database and your `vault/` files.

## Personal vs Business

Everything is split into two **modes**. Each mode has **categories** (Home & Bills, Credit Repair, Kids Schedule… / Company, Ideas, Marketing…). Each category has:

- **Context** — goals, key facts, rules (the "memory" K.I.N. reads)
- **Tasks** — with optional due dates
- **Notes** — a dated log of decisions, numbers and ideas
- **Conversation history** — past chats with K.I.N. about that category

## Your version vs the template

The **code** never contains personal information. Everything personal lives in `vault/` (files) or Supabase (cloud), plus your keys in `.env.local`, and none of those are committed to GitHub. `npm run make-template` produces a clean copy anyone can run as a demo. See **Template & sharing the code**.

## Where to go next

- New here? → **Setup (run it on your computer)**
- Want to know exactly how the assistant thinks? → **K.I.N.**
- Want every file explained? → **Code map**
