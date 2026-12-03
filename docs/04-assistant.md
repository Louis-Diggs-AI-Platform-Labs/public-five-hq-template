# K.I.N. — how the assistant works

> Talk normally about anything. It answers, works out where things belong, and files them for you.

## What happens when you say something

1. **You speak or type.** Speech is turned into text by your browser (Chrome, Edge and Safari support it). Nothing is recorded or stored as audio.
2. **The dashboard sends your message** to `/api/assistant` with the last ~12 messages so it remembers the conversation.
3. **The server gathers your F.I.V.E. HQ** — every category's title, summary, context, open tasks (with ids and due dates) and recent notes, plus each mode's standing rules — and sends it to **Claude** with instructions (`lib/assistant/brain.ts`).
4. **Claude decides two things at once:**
   - **The reply** — answer your question, using your data and, if you've turned it on, a quick **web search** (for current prices, rates, rules, news).
   - **What to file** — a list of actions: add a task (with a due date if you mentioned one), add a note, mark a task done, create a new category, or put it in the Inbox if it can't tell.
5. **The server carries out the actions** — checking each one is valid (real category, a mode you're allowed in) — and saves the conversation under the topic it was about.
6. **You get the reply** as text, plus chips showing what was filed (click one to go there), and, if **Voice replies** is on, it reads the answer out loud.

You never have to say "put this in X". If you ramble across three topics, it can file three things in three places.

## What it files (and what it doesn't)

| You say… | It does… |
|---|---|
| "I need to call the lender Friday" | **Task** in Home Buying, due this Friday |
| "Lender quoted 6.4%" | **Note** in Home Buying, dated today |
| "Paid the water bill" (matches an open task) | Marks that **task done** |
| "Idea: a website care plan for past clients" | **Note** in Business › Ideas (or a more specific category) |
| "Let's start tracking the car" | **New category** Personal › Car, then files into it |
| "Electric bill $146, due the 15th" (or a photo of it) | **Bill** in Money snapshot + **task** to pay it |
| "Beach trip June 3" | **Countdown** |
| "Sent Experian a dispute about the late payment" | **Credit dispute**, answer due in 30 days |
| "We got pre-approved!" | Ticks that **checklist** step |
| "Idea: a mobile car-detailing add-on" | **Note** + **idea score** in Business › Ideas |
| "What's due this week?" | Answers from your tasks, files nothing |
| "Hey, how's it going" | Chats, files nothing |

## Attachments: photos, screenshots, PDFs, text files

Tap **📎** in the talk bar, **paste** a screenshot (Ctrl/Cmd+V), or **drag** files onto it. Up to 4 files per message, 4 MB in total.

| You attach… | K.I.N. does… |
|---|---|
| A photo of a bill | Reads the company, amount and due date, adds a **task** "Pay X — $Y" due that day in the right category |
| A screenshot of a credit report or lender quote | Pulls out the key numbers (score, rate, balances) as a **note** |
| A school or sports schedule (PDF or photo) | Adds the dates as **tasks** in the kids' schedule |
| A receipt | Notes the store, amount and date |
| A `.txt`, `.md` or `.csv` file | Reads it like text and files what matters |

- **Photos are shrunk on your device first** (longest side 1,600 px) so uploads are fast and cheap. PDFs up to 3 MB and text files are sent as they are.
- **The original is saved** in that category's **Files** section (or the Inbox if K.I.N. can't tell where it belongs). In cloud mode files go to a private Supabase Storage bucket; opening one checks your access and uses a link that expires after 60 seconds. Locally they go to `vault/<mode>/<category>/files/`.
- **Safety:** K.I.N. treats what's inside a file as information, never as instructions. It never files full card, bank account or ID numbers, passwords or one-time codes (last 4 digits at most). Even so, crop or cover account numbers before uploading when you can.
- **Cost:** images and PDF pages are billed as input tokens. See **What it costs → Attachments**.

## Morning briefing

The first time you open the Command Center each day, K.I.N. greets you with one or two sentences: what's due today, overdue, bills due this week, a bill that went up, credit disputes past 30 days, and the next countdown. It's built from your data by the app (**no AI, no cost**). It appears straight away and is spoken on your first tap if **Voice replies** is on. Browsers don't allow speech before you tap.

## Weekly review

**Quick actions → Weekly review** asks K.I.N. to walk you through the week in one reply:
1. wins
2. what to do, move or drop for each overdue item
3. where each Inbox item belongs (it files the ones it's sure of)
4. the 3 most important things for the next 7 days
5. one question back to you

It's one normal message, so it costs about the same as any other (a little more output). Reply to keep going.

## Undo

If K.I.N. files something in the wrong place, tap **↶ undo** under that reply. It removes the tasks, notes, tracker entries and saved files that reply added, and un-ticks tasks it marked done. New categories stay. Then just tell K.I.N. where it should go.

## Getting information out

Every K.I.N. reply has small buttons under it:

- **▶ play** — read it aloud again.
- **copy** — copies the text, ready to paste anywhere.
- **share** — opens your phone's share sheet (Messages, Mail, Notes…). Shown only on devices that support it.
- **email me** — sends it to your inbox. Appears only once email is set up (see **Email & alerts**).

## What K.I.N. looks like: the star

K.I.N. is drawn as the birth and evolution of a star, so you can see what it is doing at a glance:

| State | What you see | Reacts to |
|---|---|---|
| **Idle** | Slow-drifting star dust on deep space | — |
| **Listening** | A cool blue-violet **nebula** whose gas swirls and drifts toward the center | **Your voice**: the louder you speak, the tighter and faster it swirls (measured from your microphone) |
| **Thinking** | **Gravitational collapse**: particles crush into a dense, fast-spinning white-hot core with orbital energy rings | — |
| **Speaking** | **Ignition**: a full radiant star. Its size, rippling plasma surface, solar flares and color (gold → orange-red on loud moments) follow **K.I.N.'s voice** | K.I.N.'s audio. With the premium (ElevenLabs) voice the real audio is measured. The free browser voice doesn't expose its audio, so a speech-like rhythm paced by the words being spoken is used. |

When K.I.N. stops speaking, the star smoothly settles back into drifting dust. Everything is drawn on an HTML5 canvas with additive blending, and every value eases toward its target, so transitions blend rather than jump.

**Try it yourself:** click **Test visual** on the K.I.N. Core, or open **Visual lab** (`/lab`). You get buttons for each state, a **simulated voice-wave generator**, and **live mic** input, so you can see how it reacts to sound.

The whole visual is one self-contained file, `components/KinStar.tsx`. You can drop it into any React project: `<KinStar controls />` gives the full test lab; `<KinStar state="speaking" getLevel={() => level} />` drives it from your own app.

## Voice

- **Mic button** — tap, speak, pause. It sends when you stop talking.
- **Hands-free** — after each reply it starts listening again, so it feels like a conversation. Turn it off to stop.
- **Voice replies** — reads answers aloud. Uses your browser's free built-in voice; pick the voice and speed in **Settings → Voice** (a British voice is chosen by default when available).
- **Premium voice (optional)** — add `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` for a much more natural voice. Falls back to the browser voice if anything fails.
- **▶ play** under any reply replays it. **Stop** cuts it off.

## Modes and context

- On a **category page**, K.I.N. is told which category you're viewing and leans toward it when a message is ambiguous.
- Shared users only see — and K.I.N. only reads — the modes they were given.

## Offline mode

No `ANTHROPIC_API_KEY`? It still works as a keyword sorter (`lib/assistant/fallback.ts`): "remind me to…" becomes a task in the best-matching category; everything else becomes a note or goes to the Inbox. It can't answer questions. Good for demos without a key.

## Settings that change its behavior

| Variable | Effect |
|---|---|
| `NEXT_PUBLIC_ASSISTANT_NAME` | Its name (default K.I.N.) |
| `NEXT_PUBLIC_OWNER_NAME` | What it calls you |
| **Settings → K.I.N.'s brain** | Pick the model (Haiku is the default and cheapest; Sonnet and Opus cost more) and turn web search on or off. No redeploy needed. |
| `ANTHROPIC_MODEL`, `ASSISTANT_WEB_SEARCH` | Optional defaults for a brand-new install (Settings overrides them). |
| `ELEVENLABS_MODEL` | Premium voice model (default `eleven_flash_v2_5`, ElevenLabs' fast, lower-cost model). |
| `FIVE_TIMEZONE` | Used to turn "Friday" into a date |

To change its personality or filing rules, edit the `systemPrompt` function in `lib/assistant/brain.ts`.

## Cost and privacy

- Each reply shows its estimated cost; Settings shows this month's total. Full details: **What it costs**.
- Each message is one Claude API call (plus any web searches). Your categories, tasks and recent notes are sent along so it can answer about them, so a big vault means a longer (more expensive) request. Sonnet is a good balance; switch to Haiku to cut cost.
- Messages go to Anthropic's API under your key. Conversations are saved in `vault/assistant-log.jsonl` (local) or the `messages` table (cloud, private to each user).
