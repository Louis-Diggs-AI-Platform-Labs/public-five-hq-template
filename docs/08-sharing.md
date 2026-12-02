# Sharing with other people

> Two ways to share: give someone access to your F.I.V.E. HQ, or give them their own copy.

## Option A — let someone into your F.I.V.E. HQ (cloud mode)

Good for a spouse, a business partner, or an assistant.

1. **Settings → Sharing**.
2. Enter their email, pick what they can see: **Personal**, **Business**, or both, and **Can edit** or **View only**.
3. Send them your site's link. They sign in with that email and the access is applied automatically.

What they get:

- The categories, tasks and notes of the modes you shared, live. Anything they add, you see.
- Their own K.I.N. that works on the shared data. **Their chats are private to them** and yours to you.
- If they also have their own workspace, they can switch between workspaces in Settings.

Remove someone any time from the same panel. Access is enforced by the database (Row Level Security), so a business partner given only **Business** can't see Personal even by calling the API directly.

**Examples**

| Person | Modes | Access |
|---|---|---|
| Spouse | Personal | Can edit |
| Business partner | Business | Can edit |
| Accountant at tax time | Business | View only |

## Option B — give someone their own copy

Good for friends, your community, or anyone who wants a F.I.V.E. HQ of their own.

1. Run `npm run make-template` (see **Template & sharing the code**).
2. Push the template to a public GitHub repo.
3. They clone it, run `npm install && npm run dev`, and they have their own system with demo data, with no access to yours.

## Local mode note

In local mode your data is files on your computer, so there's no live sharing. Use Option B, or switch to cloud mode (see **Deploy**) for Option A.
