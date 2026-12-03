# Where your data goes

> Exactly which services see what, who in your F.I.V.E. HQ can see what, and what never leaves your control.

F.I.V.E. HQ has no central server run by its author. **You** deploy your own copy, with your own accounts. Nobody else — including whoever shared the template with you — can see your data.

## Which services see what

| Service | What it receives | Why |
|---|---|---|
| **Your Supabase project** | Everything you save: categories, context, tasks, notes, inbox, your chats with K.I.N., usage numbers, logins. | It's your database. Only your deployment holds its keys. |
| **Anthropic (Claude API)** | Each message you send K.I.N., the last ~12 messages of the conversation, and a summary of your F.I.V.E. HQ (category titles and context, open tasks, recent notes). | So K.I.N. can answer about your life and decide where to file things. See Anthropic's privacy policy and commercial terms for how API data is handled. |
| **Vercel** | All web requests to your site pass through it (it runs the app). | Hosting. Vercel's Terms of Service include a clause about content on Hobby plans; read the "Hobby Plan" and AI sections of vercel.com/terms if this matters to you. |
| **Anthropic — attachments** | Photos, screenshots, PDFs and text files you attach to a message. | So K.I.N. can read them. The original is stored only in **your** Supabase Storage (private bucket). |
| **Resend** (only if you set up email) | The text of replies you choose to email, and the daily brief (task names, due dates, inbox count). | Delivering email to you. |
| **Your browser's speech recognition** (only when you tap the mic) | Your voice audio. | Turns speech into text. In **Chrome**, recognition is done on Google's servers; other browsers use their own speech services. Typing never uses this. |
| **Your browser's voice** (spoken replies) | K.I.N.'s reply text, processed by your device's built-in voices. | Reading replies aloud. |
| **ElevenLabs** (only if you add premium voice) | The text of K.I.N.'s replies. | Turns it into natural speech. |
| **Claude web search** (only if you turn it on) | The search queries K.I.N. decides to run. | Looking up current facts. |

Nothing is sent to any analytics, advertising or tracking service. The app has none.

## Who inside your F.I.V.E. HQ sees what

- **The owner** (whoever completed setup) sees everything and controls who else gets in.
- **People you add** see only the modes you chose (Personal, Business or both), and can only edit if you allowed it. This is enforced by the database itself (Row Level Security), not just hidden in the interface.
- **Chats with K.I.N. are private to each person**, even within the same F.I.V.E. HQ. What K.I.N. *files* (tasks, notes) goes into the shared categories.
- **Sign-ups are closed.** Only the first person (the owner) gets an F.I.V.E. HQ automatically; everyone else gets in only when the owner adds them.

## Keys and secrets

- Your Claude and ElevenLabs keys, and Supabase's server key, live only in Vercel's environment variables and are used only on the server. They are never sent to the browser or written into the code.
- The server key is used only on the server, for: first-run setup; owner actions in Settings → People (each request checks you're the owner first); storing attachments and making 60-second links to them (after the database confirms you can see that file); and the daily brief email.
- **Demo mode** never loads your data: demo visitors get a separate copy of the sample data, stored temporarily on the server and deleted within a day. Their K.I.N. messages go to Anthropic like anyone's.
- The background music is generated in your browser and sends nothing anywhere.
- Never commit keys to GitHub. Keys found in public repos are often disabled automatically by the provider.

## Your data, your copy

- **Settings → Backup** downloads everything you can see as one file.
- Deleting your Supabase project deletes the data. Deleting the Vercel project takes the site offline.
- In **local mode** (running on your own computer without a database), everything stays in the `vault/` folder on that computer, except what's sent to Anthropic/ElevenLabs/speech recognition as described above.
