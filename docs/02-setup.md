# Setup — run it on your computer

> From zero to talking with K.I.N. in about 10 minutes. Want it online instead? See **Go live**.

## What you need

- **Node.js 20 or newer** — check with `node -v`. Get it at nodejs.org.
- **Cursor** (or VS Code) to open the project.
- **An Anthropic API key** for the assistant's brain — console.anthropic.com → API Keys. Without one, K.I.N. still files things by keyword but can't answer questions ("offline mode").
- Optional: **Claude Code** — install from Anthropic's docs, then type `claude` in Cursor's terminal.

## Steps

1. **Get the code**
   ```bash
   git clone <your repo url> five-hq
   cd five-hq
   npm install
   ```
2. **Add your settings.** Copy the example file and fill in at least your name and API key:
   ```bash
   cp .env.example .env.local
   ```
   ```
   NEXT_PUBLIC_OWNER_NAME=Alex
   ANTHROPIC_API_KEY=sk-ant-...
   FIVE_TIMEZONE=America/New_York
   ```
3. **Create your vault** (your private data folder):
   ```bash
   npm run vault:init -- --blank   # empty starter categories
   # or
   npm run vault:init              # fictional demo data to explore first
   ```
   If you skip this, the app creates `vault/` from the demo data on first run.
4. **Start it**
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000**. Tap the mic (allow microphone access) or type.

## First things to say to K.I.N.

- "My electric bill is $210 this month, that feels high."
- "Remind me to pull my credit reports Friday."
- "Idea: a monthly workshop for local small businesses."
- "What's due this week?"

Watch the green chips under each reply: they show exactly what was filed and where.

## Checking it worked

Go to **Settings**: the green/amber dots show what's configured, **K.I.N.'s brain** lets you pick the model and web search, and you can see what your messages have cost.
