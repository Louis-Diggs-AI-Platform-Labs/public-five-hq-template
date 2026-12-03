'use client';
// Settings → People: add someone with a password (no email needed), choose what they see, reset passwords.
import { useEffect, useState } from 'react';

interface Person {
  user_id: string;
  email: string;
  name: string;
  role: string;
  modes: string[];
}
interface Invite {
  email: string;
  role: string;
  modes: string[];
}

function tempPassword() {
  const words = ['sun', 'palm', 'wave', 'star', 'surf', 'bay', 'reef', 'glow', 'coral', 'breeze'];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  return `${pick()}-${pick()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function PeoplePanel() {
  const [people, setPeople] = useState<Person[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [form, setForm] = useState({ name: '', email: '', password: tempPassword(), role: 'editor', modes: ['personal', 'business'] });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch('/api/people')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setMsg({ ok: false, text: d.error });
        setPeople(d.people || []);
        setInvites(d.invites || []);
      });
  useEffect(() => {
    load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await fetch('/api/people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: d.error });
    setMsg({ ok: true, text: d.existing ? d.message : `${d.message} Temporary password: ${form.password}` });
    setForm({ name: '', email: '', password: tempPassword(), role: 'editor', modes: ['personal', 'business'] });
    load();
  }

  async function reset(p: Person) {
    const pw = tempPassword();
    if (!confirm(`Reset ${p.email}'s password to "${pw}"?`)) return;
    const r = await fetch('/api/people', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: p.user_id, password: pw }) });
    const d = await r.json();
    setMsg(r.ok ? { ok: true, text: `${d.message} New temporary password for ${p.email}: ${pw}` } : { ok: false, text: d.error });
  }

  async function remove(body: object, label: string) {
    if (!confirm(`Remove ${label}'s access?`)) return;
    await fetch('/api/share', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    load();
  }

  const flip = (m: string) => setForm((f) => ({ ...f, modes: f.modes.includes(m) ? f.modes.filter((x) => x !== m) : [...f.modes, m] }));

  return (
    <div className="share">
      <form onSubmit={add} className="people-form">
        <div className="two-col">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Their first name" aria-label="Name" />
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Their email (their login)" aria-label="Email" />
        </div>
        <div className="two-col">
          <label>
            <span className="small muted">Temporary password</span>
            <span className="pw-row">
              <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-label="Temporary password" />
              <button type="button" className="link-btn" onClick={() => setForm({ ...form, password: tempPassword() })}>
                new
              </button>
            </span>
          </label>
          <label>
            <span className="small muted">Access</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} aria-label="Access level">
              <option value="editor">Can edit</option>
              <option value="viewer">View only</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="small muted">Can see</legend>
          <label>
            <input type="checkbox" checked={form.modes.includes('personal')} onChange={() => flip('personal')} /> Personal
          </label>
          <label>
            <input type="checkbox" checked={form.modes.includes('business')} onChange={() => flip('business')} /> Business
          </label>
        </fieldset>
        <button className="btn primary" disabled={busy}>
          {busy ? 'Adding…' : 'Add person'}
        </button>
      </form>
      {msg && <p className={`small ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</p>}

      <h4>People with access</h4>
      <ul className="people">
        {people.map((p) => (
          <li key={p.user_id}>
            <span>
              <b>{p.name || p.email}</b> {p.name && <span className="muted small">{p.email}</span>}
            </span>
            <span className="muted small">
              {p.role === 'owner' ? 'owner' : `${p.modes.join(' + ')} · ${p.role === 'viewer' ? 'view only' : 'can edit'}`}
            </span>
            {p.role !== 'owner' && (
              <>
                <button className="link-btn" onClick={() => reset(p)}>
                  Reset password
                </button>
                <button className="link-btn" onClick={() => remove({ user_id: p.user_id }, p.email)}>
                  Remove
                </button>
              </>
            )}
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.email}>
            <span>{i.email}</span>
            <span className="muted small">waiting for first sign-in · {i.modes.join(' + ')}</span>
            <button className="link-btn" onClick={() => remove({ email: i.email }, i.email)}>
              Cancel
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small">
        Nothing is emailed. Send them your site’s address and their temporary password (text or in person). Each person signs in on their own
        devices; their chats with K.I.N. stay private, and their K.I.N. messages count toward your Claude bill.
      </p>
    </div>
  );
}
