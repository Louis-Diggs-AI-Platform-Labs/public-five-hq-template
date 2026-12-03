# Sharing with other people

> Two ways to share: give someone access to your F.I.V.E. HQ, or give them their own copy.

## Option A — let someone into your F.I.V.E. HQ (cloud mode)

Good for a spouse, a business partner, or an assistant.

### Step 1: say what they can see

**Settings → Sharing** → enter their email → choose **Personal**, **Business** or both → **Can edit** or **View only** → **Invite**.

This only *saves* the permission. It doesn't send anything. Access is applied the moment they sign in with that email, by any method below.

### Step 2: give them a way to sign in

**Way 1 — Password (no email needed, recommended to start)**

1. Supabase → **Authentication → Users → Add user → Create new user**.
2. Enter **the same email** you invited, a temporary password, and tick **Auto Confirm User** → **Create user**.
3. Send them your site's link and the temporary password (text it, tell them in person).
4. They open the site → **Sign in → Password** → email + password. They can set their own password in **Settings → Your login**.

No email service involved, so this works right away.

**Way 2 — Email sign-in links (needs an email service)**

Supabase's built-in email only delivers to members of your Supabase team. To send links to anyone, connect a custom SMTP service in **Supabase → Authentication → Emails → SMTP Settings**:

- **Resend / Brevo / Postmark** need a domain you own (not a `vercel.app` address). Use a subdomain of a domain you already have, e.g. `mail.yourdomain.com`: add it in the provider, copy the DNS records they give you into your domain's DNS (GoDaddy, Cloudflare, etc.), wait for "Verified", then paste the provider's SMTP settings into Supabase. Sender address like `hq@mail.yourdomain.com`.
- **No domain?** Gmail works as SMTP for small use: turn on 2-Step Verification in your Google account, create an **App password**, then in Supabase use host `smtp.gmail.com`, port `465`, username = your Gmail address, password = the app password, sender = your Gmail address.

Once that's set, they can use **Sign in → Email me a link**.

### Several people, several devices

- Each device signs in on its own. Signing in on your phone doesn't sign you out on your laptop, and **Sign out** (top bar, or Settings → Your login) only signs out the device you're on.
- To switch people on one device (say you're checking what your partner sees), tap **Sign out**, then sign in with the other email and password. Sign-out also clears K.I.N.'s chat on that screen so the next person doesn't see it.
- Every person has their own login; nobody needs to share yours.

### Lock the door

After everyone you want has an account: **Supabase → Authentication → Sign In / Providers → turn off "Allow new users to sign up"**. Then only people you create in Supabase can get in, so strangers can't make accounts and use your K.I.N. (and your API credits).

### What they get

- The categories, tasks and notes of the modes you shared, live. Anything they add, you see.
- Their own K.I.N. that works on the shared data. **Their chats are private to them** and yours to you.
- If they also have their own workspace, they can switch between workspaces in Settings.

Remove someone any time from the same Sharing panel (and delete their user in Supabase if you want them fully gone). Access is enforced by the database (Row Level Security), so a business partner given only **Business** can't see Personal even by calling the API directly.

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
