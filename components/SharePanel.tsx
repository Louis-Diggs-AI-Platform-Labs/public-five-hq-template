'use client';
import { useEffect, useState } from 'react';

interface Invite {
  email: string;
  role: string;
  modes: string[];
}
interface Member {
  user_id: string;
  role: string;
  modes: string[];
}

export default function SharePanel() {
  const [email, setEmail] = useState('');
  const [modes, setModes] = useState<string[]>(['personal', 'business']);
  const [role, setRole] = useState('editor');
  const [invites, setInvites] = useState<Invite[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [msg, setMsg] = useState('');

  const load = () =>
    fetch('/api/share')
      .then((r) => r.json())
      .then((d) => {
        setInvites(d.invites || []);
        setMembers(d.members || []);
      });
  useEffect(() => {
    load();
  }, []);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const r = await fetch('/api/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, modes, role }),
    });
    const d = await r.json();
    if (!r.ok) return setMsg(d.error);
    setMsg(
      `Saved. ${email} gets access the moment they sign in with that email. ` +
        `No email is sent. To give them a password login: Supabase → Authentication → Users → Add user → Create new user → ` +
        `enter ${email} and a temporary password, tick “Auto Confirm User”, then send them this site’s link and the password.`,
    );
    setEmail('');
    load();
  }

  async function remove(body: object) {
    await fetch('/api/share', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    load();
  }

  const flip = (m: string) => setModes((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));

  return (
    <div className="share">
      <form onSubmit={invite} className="share-form">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="their@email.com" aria-label="Email" />
        <fieldset>
          <legend className="muted small">Can see</legend>
          <label><input type="checkbox" checked={modes.includes('personal')} onChange={() => flip('personal')} /> Personal</label>
          <label><input type="checkbox" checked={modes.includes('business')} onChange={() => flip('business')} /> Business</label>
        </fieldset>
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Access level">
          <option value="editor">Can edit</option>
          <option value="viewer">View only</option>
        </select>
        <button className="btn primary">Invite</button>
      </form>
      {msg && <p className="small">{msg}</p>}

      <h4>People with access</h4>
      <ul className="people">
        {members.map((m) => (
          <li key={m.user_id}>
            <span>{m.role === 'owner' ? 'You (owner)' : `Member ${m.user_id.slice(0, 8)}`}</span>
            <span className="muted small">{m.modes.join(' + ')} · {m.role}</span>
            {m.role !== 'owner' && <button className="link-btn" onClick={() => remove({ user_id: m.user_id })}>Remove</button>}
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.email}>
            <span>{i.email}</span>
            <span className="muted small">pending · {i.modes.join(' + ')} · {i.role}</span>
            <button className="link-btn" onClick={() => remove({ email: i.email })}>Cancel</button>
          </li>
        ))}
      </ul>
      <p className="muted small">
        Shared people see the same categories, tasks and notes. Their chats with K.I.N. stay private to them. They can sign in with a
        password you create for them (no email needed) or an email link (needs email sending set up in Supabase).
      </p>
    </div>
  );
}
