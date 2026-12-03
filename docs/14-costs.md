# What it costs — plain facts

> Every service F.I.V.E. HQ uses, what's free, what isn't, and worked examples. Prices checked 3 December 2026.

**Short version:** hosting and the database are free for personal use. **K.I.N.'s brain (the Claude API) is pay-per-use and is not free.** On the default model, a typical month of personal use is likely to cost well under a few dollars, and the app shows you an estimate after every reply and a running monthly total in **Settings**.

Prices change. Each provider's own pricing page (linked below) is the source of truth; this page and the app's estimates are only as current as the date above.

## Service by service

| Service | What it does here | Cost | Limits to know |
|---|---|---|---|
| **Vercel — Hobby** | Hosts the website | Free | Hobby is for **personal, non-commercial use only**; business use requires the Pro plan. If you go over the free usage limits, the feature pauses rather than billing you. |
| **Supabase — Free** | Database + logins | Free | **2 active projects.** A free project **pauses after 1 week with no activity**; restore it with one click in the Supabase dashboard (paused projects can be restored for up to a year). 500 MB database per project — far more than a personal F.I.V.E. HQ needs. No automatic backups on Free: use **Settings → Backup**. |
| **Anthropic — Claude API** | K.I.N. answers and files things | **Pay per use** | Billed per token (a token ≈ ¾ of a word). No monthly fee. New accounts get a small amount of free test credit. You add credit in the Anthropic Console and can set a spending limit there. |
| **Claude web search** (optional, off by default) | Lets K.I.N. look up current facts | **$10 per 1,000 searches** (1¢ each) plus normal token costs | K.I.N. uses at most 3 searches per message, only when needed. |
| **Browser voice** | Mic input and spoken replies | Free | Built into Chrome, Edge and Safari. See **Where your data goes** for how browsers process speech. |
| **Resend** (optional) | "Email me" and the daily brief | Free plan: 3,000 emails a month, 100 a day | Without your own domain, it can only send to **your own Resend account email**. |
| **Supabase Storage** | Attachments (photos, PDFs) | Free up to **1 GB** | Phone photos are shrunk before upload (usually a few hundred KB each). |
| **ElevenLabs** (optional) | More natural voice | Free plan has a monthly credit allowance; paid plans start at a few dollars a month | Billed per character of spoken text. The free plan may block requests from cloud servers ("unusual activity"); if premium voice doesn't play, that's usually why. |

## Claude model prices (per million tokens)

| Model | In (what K.I.N. reads) | Out (what it writes) | Good for |
|---|---|---|---|
| **Haiku 5.5** *(default)* | $0.10 | $0.50 | Everyday filing, reminders, quick answers |
| **Sonnet 5.5** | $2.00 | $10.00 | Planning, longer explanations |
| **Opus 5.5** | $4.00 | $20.00 | Deepest reasoning; rarely needed here |

Haiku 5.5's rate applies to prompts up to 100,000 tokens; a single prompt longer than that is billed at $0.50 in / $2.50 out. A personal F.I.V.E. HQ message is far below that.

Change the model any time in **Settings → K.I.N.'s brain**, no redeploy needed.

## Worked examples

**What one message contains.** Each time you talk to K.I.N., it sends your message plus a summary of your F.I.V.E. HQ (categories, open tasks, recent notes) so it can answer about *your* life. For a starter setup that's roughly **4,000 tokens in**; a reply with filing instructions is roughly **300 tokens out**. A bigger HQ (many categories and tasks) sends more, so costs rise with it.

| Model | Per typical message | 30 messages a day for a month (≈900) |
|---|---|---|
| Haiku 5.5 | ≈ $0.00055 | ≈ $0.50 |
| Sonnet 5.5 | ≈ $0.011 | ≈ $9.90 |
| Opus 5.5 | ≈ $0.022 | ≈ $19.80 |

Math for Haiku: 4,000 × $0.10 / 1,000,000 + 300 × $0.50 / 1,000,000 = $0.0004 + $0.00015 = $0.00055.

**With web search on:** each search adds 1¢ plus the text of the results K.I.N. reads (often a few thousand extra tokens). On Haiku, the search fee is usually the bigger part.

**Attachments:** Claude reads images in 28×28-pixel patches, one token per patch. A full-size photo is capped at about **1,600 tokens on standard models** and about **4,800 on high-resolution models**, whichever tier your model is in (see Anthropic's Vision page). On Haiku that's roughly **$0.0002–$0.0005 per photo**; on Sonnet roughly **$0.003–$0.01**. Each PDF page costs its text plus an image of the page, so a few-page PDF is usually a few thousand tokens. The cost chip on each reply shows the real number.

**Personal vs Business:** Settings → K.I.N.'s brain shows this month's cost split by which side each message was about (Personal, Business, or general chat). Useful for keeping business AI spend on your company's books. Messages before this update count as "General".

**Demo visitors:** each gets a few K.I.N. answers on your key (default 15, cheapest model, no web search), with a cap of 100 a day for all demos together. That's about a cent per visitor. Everything else in the demo is free.

**Free features:** the morning briefing, money totals, countdowns, dispute dates, checklists, idea ranking, family board, search, undo and the daily brief email don't use AI. Only K.I.N.'s replies (including scoring an idea or a weekly review) do.

**Shared people:** messages sent by people you share with are billed to the owner's Claude account (the key belongs to the owner's deployment). Settings → Usage shows the total for everyone.

## How the app keeps this transparent

- **After every reply** you'll see a small chip like `≈ $0.0006`. Hover or tap it for the exact token counts and model.
- **Settings → K.I.N.'s brain & costs** shows this month's messages, tokens, web searches, premium-voice characters and an estimated total, plus the price per typical message for each model.
- Estimates use the token counts the Claude API reports for each reply and the published prices in `lib/pricing.ts` (with the date they were checked). Your **actual bill** is in the Anthropic Console.

## Keeping costs down

1. Stay on **Haiku** unless you need more.
2. Leave **web search** off unless you want live facts.
3. Set a **monthly spending limit** in the Anthropic Console.
4. Archive categories you no longer use (fewer categories = smaller messages).
5. Set a **daily message limit** per person (Settings → K.I.N.'s brain; default 200).
6. If you're on a Claude **Max or Team** subscription, those plans now include monthly API credits that can cover K.I.N.

## Sources

- Claude API pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Vercel Hobby plan and fair use: https://vercel.com/docs/plans/hobby · https://vercel.com/docs/limits/fair-use-guidelines
- Supabase pricing and project pausing: https://supabase.com/pricing · https://supabase.com/docs/guides/platform/free-project-pausing
- ElevenLabs API pricing: https://elevenlabs.io/pricing/api
- Claude image tokens: https://platform.claude.com/docs/en/build-with-claude/vision
- Resend pricing: https://resend.com/pricing
- Supabase pricing (Storage): https://supabase.com/pricing
