# Troubleshooting

> Quick fixes for the usual problems.

| Problem | Fix |
|---|---|
| Mic button is greyed out | Your browser doesn't support speech recognition. Use Chrome, Edge or Safari. Firefox doesn't support it. |
| Mic does nothing | Allow microphone access (padlock icon in the address bar). Speech recognition needs `https://` or `localhost`. |
| No voice replies | Check "Voice replies" is on and your volume is up. Try **Settings → Voice → Test voice**. Some browsers need one click on the page before they're allowed to speak. |
| Voice cuts off | Fixed by speaking sentence by sentence, but very long answers can still stop in some Chrome versions; tap ▶ play to resume. |
| "Offline mode" chip | No `ANTHROPIC_API_KEY`. Add it to `.env.local` (local) or Vercel env vars, then restart / redeploy. |
| K.I.N. error about the model | Your key may not have access to that model. Pick another in **Settings → K.I.N.'s brain**. |
| Answers are slow | Web search adds a few seconds; turn it off in **Settings → K.I.N.'s brain**. Haiku is the fastest model. |
| Filed into the wrong category | Tell it ("that should be under Family") and it files it there too; tick off the misplaced copy. Clearer one-line summaries in each `CONTEXT.md` improve routing. |
| A category I made in files doesn't show | Folder must be `vault/personal/<name>/` or `vault/business/<name>/` and contain `CONTEXT.md`. Names starting with `_` or `.` are hidden. |
| Invited person got no email | Nothing is emailed by design. Add them with a password in **Settings → People** and give them the password yourself. |
| Signed in but see "hasn't been shared with your email yet" | The owner hasn't added that email. Ask them to add it in Settings → People. |
| Costs look higher than expected | Check the model in Settings (Sonnet/Opus cost 20–40× Haiku) and whether web search is on. A very large HQ also sends more text per message. |
| Login email never arrives | Supabase's built-in email is rate-limited; check spam, or set up custom SMTP in Supabase → Auth → Emails. Check the redirect URL is listed (Deploy step 2). |
| Signed in but see nothing | Run the SQL migration *before* the first sign-in. If you signed in first, delete your user in Supabase → Authentication and sign in again. |
| `npm run sync` says something is missing | Add the named variables to `.env.sync` (see Deploy). |
| Template build stops with "contains …" | A blocklisted word is in a project file. Move that content into `vault/` or `.env.local`. |
| Changes on Vercel demo disappear | Expected without Supabase: the demo uses a scratch copy that resets. Add Supabase for real storage. |
