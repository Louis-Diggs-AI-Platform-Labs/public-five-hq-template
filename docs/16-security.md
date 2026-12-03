# Security

> What protects your F.I.V.E. HQ, and a short checklist of things only you can do.

## What's built in

| Protection | What it does |
|---|---|
| **Your own copy, your own accounts** | Every F.I.V.E. HQ is a separate deployment with its own database and keys. There's no shared server. |
| **Setup code** | With `SETUP_CODE` set (the deploy button asks for it), nobody can claim a fresh site as its owner without the code. |
| **Closed sign-ups** | Only the owner gets an F.I.V.E. HQ. Anyone else only gets in when the owner adds them. A stranger who makes an account sees nothing and can't use K.I.N. |
| **Database-level permissions** | Supabase Row Level Security checks every read and write: people only see the modes you gave them, view-only people can't edit, and each person's chats with K.I.N. are private to them. |
| **Private files** | Attachments are stored in a private bucket. Opening one checks your access first and uses a link that expires in 60 seconds. |
| **Secrets stay on the server** | Claude, ElevenLabs, Resend and Supabase secret keys live only in Vercel's environment variables. They are never sent to the browser or stored in the code. |
| **Daily message limit** | Each person can send a set number of messages to K.I.N. per 24 hours (default 200, Settings → K.I.N.'s brain), so nobody can run up your Claude bill. |
| **Safe file handling** | Only photos, PDFs and text files are accepted, with size limits; file names are cleaned; K.I.N. treats file contents as information, never as instructions. |
| **Sensitive numbers** | K.I.N. is told never to file full card, bank account, routing or ID numbers, passwords or one-time codes (last 4 digits at most). |
| **Browser protections** | Security headers stop the site being embedded in other pages, limit the mic/camera to your own site, and block content-type tricks. Content you or others write is shown as text, never run as code. |
| **Demo mode isolation** | Demo visitors only ever get sample data. Settings, people, email, voice keys and exports are blocked for them. Handing over your phone signs you out first. Demo links can be replaced or turned off any time, and demo K.I.N. use is capped. |
| **Undo is permission-checked** | Undo goes through the same permission checks as any edit, so view-only people can't remove anything. |
| **Sign out per device** | Signing out on one device doesn't affect your others; it also clears K.I.N.'s chat from that screen. |

## Your checklist

- [ ] **Turn on two-factor sign-in** (2FA) for GitHub, Vercel, Supabase, Anthropic, ElevenLabs and Resend. Whoever controls those accounts controls your F.I.V.E. HQ.
- [ ] **Use a strong, unique password** for your F.I.V.E. HQ owner login (a password manager helps).
- [ ] **Set a monthly spending limit** in the Anthropic Console, and a credit limit on your ElevenLabs key.
- [ ] **Keep the private repo private.** Never commit `.env` files or keys. If a key leaks, delete it at the provider and create a new one, then update Vercel and redeploy.
- [ ] **Only add people you trust**, with the least access they need (view-only, one mode). Remove people you no longer share with: Settings → People → Remove.
- [ ] **Download a backup** now and then (Settings → Backup). The free Supabase plan has no automatic backups.
- [ ] **Don't upload** full ID cards, Social Security cards, or full bank/card statements unless you need them stored. Crop or cover account numbers first.
- [ ] **Update** when new versions come out (database updates are in Setup).

## If something goes wrong

| Situation | Do this |
|---|---|
| A key leaked | Revoke it at the provider (Anthropic / ElevenLabs / Resend / Supabase), create a new one, update Vercel → Settings → Environment Variables, redeploy. |
| Someone shouldn't have access | Settings → People → Remove. For full removal, also delete their user in Supabase → Authentication → Users. |
| Lost phone | Change your password in Settings → Your login. |
| Unexpected Claude charges | Check Settings → Usage, lower the daily limit, switch to Haiku, and check the Anthropic Console. |
