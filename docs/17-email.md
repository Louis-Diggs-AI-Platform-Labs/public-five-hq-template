# Email & alerts

> Optional: send K.I.N. replies to your inbox and get a free daily brief email. Uses Resend.

## What you get

- **"email me"** under every K.I.N. reply: sends that reply to your inbox.
- **Daily brief** every morning: overdue tasks, tasks due today, the next 7 days, bills due this week, bills that went up, credit disputes past 30 days, countdowns in the next week, and how many Inbox items need sorting. It's built straight from your data, with **no AI, so it costs nothing**. If there's nothing to report, no email is sent.
- **On-screen alerts** are always on (no setup): the Command Center's **Alerts** panel shows overdue items, things due today and Inbox items.

## Set it up (about 5 minutes, free)

1. Make a free account at **resend.com** and create an **API key** (Sending access is enough).
2. In **Vercel → your project → Settings → Environment Variables**, add:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | The key from step 1 (starts with `re_`) |
| `EMAIL_TO` | **The email you signed up to Resend with** |
| `CRON_SECRET` | Any long random text (it protects the daily brief from being triggered by strangers) |

3. **Redeploy** (Deployments → ⋯ → Redeploy). The "email me" button appears for the owner.

The daily brief runs once a day from `vercel.json` (`0 11 * * *` = 11:00 UTC, which is 6–7 am US Eastern). On Vercel's free Hobby plan scheduled jobs run once a day and may start any time within that hour. Change the time by editing `vercel.json`.

## The one important limit

Without your own domain, Resend sends from its test address `onboarding@resend.dev`, which **can only deliver to your own Resend account email**. That's why `EMAIL_TO` must be that address, and why only the **owner** gets "email me" by default. Gmail, Yahoo and other free addresses can't be used as the *sender*.

**To email everyone you share with:** verify a domain you own in Resend (it gives you DNS records to add), then also set:

| Name | Value |
|---|---|
| `EMAIL_FROM` | e.g. `F.I.V.E. HQ <hq@mail.yourdomain.com>` |

Then each person's "email me" goes to their own login email.

## Costs

Resend's free plan: 3,000 emails a month, 100 a day. A daily brief plus a few "email me"s is far below that. See **What it costs**.

## Other ways to keep information (no setup)

- **copy** under each reply, then paste into Notes, Messages or an email.
- **share** (on phones) opens the share sheet.
- **Settings → Backup** downloads everything.
