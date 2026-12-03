// Optional email through Resend (server only).
// • No domain: set EMAIL_TO to your Resend account email. Only the OWNER can be emailed
//   (Resend's test sender, onboarding@resend.dev, only delivers to that address).
// • Your own verified domain: also set EMAIL_FROM (e.g. "F.I.V.E. HQ <hq@mail.yourdomain.com>");
//   then each person can email replies to their own login address.
import { config } from './config';
import type { Me } from './store/types';

export function emailConfigured() {
  return !!(config.resendKey && (config.emailTo || config.emailFrom));
}

/** Who "email me" goes to for this person, or null if they can't be emailed. */
export function recipientFor(me: Me): string | null {
  if (!emailConfigured()) return null;
  if (config.emailFrom) return me.email || (me.isOwner ? config.emailTo : '') || null;
  return me.isOwner && config.emailTo ? config.emailTo : null;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: config.emailFrom || 'F.I.V.E. HQ <onboarding@resend.dev>',
      to: [to],
      subject: subject.slice(0, 120),
      text,
      html: html || `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(text)}</div>`,
    }),
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error((d as { message?: string }).message || `Email service error (${r.status})`);
  }
}
