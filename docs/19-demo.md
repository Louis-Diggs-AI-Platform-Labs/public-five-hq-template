# Demo mode

> Show F.I.V.E. HQ to a friend, neighbor or business contact without them seeing any of your information.

## What a demo visitor sees

Sample data for an **imaginary family and business**: tasks, notes, bills, countdowns, a credit dispute, a home-buying checklist and scored ideas. Dates are shifted to look current. They can try everything: talk to K.I.N., attach a photo, tick things off.

**Your data is never loaded.** While a browser is in demo mode, every page and every request uses a private, throw-away copy of the sample data instead. People, settings, costs, email and premium voice are blocked in the demo. Each visitor's copy is deleted within a day.

## Two ways to start

| Way | How | Good for |
|---|---|---|
| **Hand over your phone** | Settings → Demo mode → **Show demo on this device** | Showing someone in person |
| **Send a link** | Settings → Demo mode → **Create a demo link**, then Copy | Business contacts, friends far away |

- **Hand-over signs you out on that device first**, so if they tap "Exit demo" they land on the sign-in page, not your data. Sign back in with your password when you're done.
- **Demo links** keep working until you tap **New link** (the old one stops) or **Turn off link**.

## K.I.N. in the demo and what it costs

Demo visitors use **your** Claude key, always on the cheapest model (Haiku) with web search off. You choose how many real answers each visitor gets (default 15). After that, K.I.N. still files by keyword but doesn't answer questions. On top of that, all demo visitors together are capped at 100 messages a day (change with the `DEMO_DAILY_LIMIT` environment variable).

At Haiku's prices a demo message costs well under a cent, so 15 messages is about one cent. See **What it costs**.

## Limits to know

- The demo copy lives in the server's temporary storage. On Vercel that storage can be cleared at any time, so a long demo may reset to the fresh sample data.
- Premium (ElevenLabs) voice is off in the demo; the free browser voice works.
