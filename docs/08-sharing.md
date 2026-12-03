# Sharing with other people

> Two ways to share: give someone access to your F.I.V.E. HQ, or give them their own copy.

## Option A — let someone into your F.I.V.E. HQ (cloud mode)

Good for a spouse, a business partner, or an assistant.

### Add someone (Settings → People)

1. **Settings → People**: their first name, their email (this is their login name; nothing is sent to it) and a temporary password (one is suggested for you).
2. Choose **Personal**, **Business** or both, and **Can edit** or **View only** → **Add person**.
3. Give them your site's address and the temporary password (text it or tell them in person).
4. They open the site → **Sign in → Password**. They can change the password in **Settings → Your login**.

Forgot their password? **Settings → People → Reset password** gives them a new temporary one. **Remove** takes their access away immediately.

No email service is needed for any of this.

> If Settings → People only shows an email box (no password), your deployment is missing the Supabase secret key. Add `SUPABASE_SECRET_KEY` (see **Go live**) and redeploy, or use the manual way: Supabase → Authentication → Users → **Add user** with the same email and **Auto Confirm User** ticked.

### Optional: email sign-in links

Supabase's built-in email only delivers to members of your Supabase team. To send sign-in links to anyone, connect a custom SMTP service in **Supabase → Authentication → Emails → SMTP Settings**:

- **Resend / Brevo / Postmark** need a domain you own (not a `vercel.app` address). Use a subdomain like `mail.yourdomain.com`: add it in the provider, copy the DNS records they give you into your domain's DNS, wait for "Verified", then paste the provider's SMTP settings into Supabase.
- **No domain?** Gmail works for small use: turn on 2-Step Verification, create an **App password**, then use host `smtp.gmail.com`, port `465`, your Gmail address as username and sender, and the app password.

### Several people, several devices

- Each device signs in on its own. Signing in on your phone doesn't sign you out on your laptop, and **Sign out** (top bar, or Settings → Your login) only signs out the device you're on.
- To switch people on one device (say you're checking what your partner sees), tap **Sign out**, then sign in with the other email and password. Sign-out also clears K.I.N.'s chat on that screen so the next person doesn't see it.
- Every person has their own login; nobody needs to share yours.

### Who can get in

Sign-ups are **closed by default**: only the first person (the owner, created in Setup) gets an F.I.V.E. HQ, and everyone else gets in only when the owner adds them. A stranger who somehow creates an account gets no access to anything, and can't use K.I.N. on your API credits. For belt-and-braces you can also turn off **Allow new users to sign up** in Supabase → Authentication → Sign In / Providers.

### What they get

- The categories, tasks and notes of the modes you shared, live. Anything they add, you see.
- Their own K.I.N. that works on the shared data. **Their chats are private to them** and yours to you. Their messages to K.I.N. count toward the owner's Claude bill (Settings shows the total).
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
