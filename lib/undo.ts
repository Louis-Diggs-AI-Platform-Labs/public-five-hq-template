// Undo for anything K.I.N. just filed. The reply carries a list of reverse operations;
// the Undo chip sends them back here. Every operation still goes through the store,
// so the database's permission checks apply exactly as for any other edit.
import { isMode, type Mode } from './config';
import type { Item } from './items';
import type { Store } from './store/types';

export type UndoOp =
  | { t: 'task'; mode: Mode; slug: string; id: string } // remove a task that was added
  | { t: 'note'; mode: Mode; slug: string; id: string } // remove a note that was added
  | { t: 'done'; mode: Mode; slug: string; id: string } // un-tick a task
  | { t: 'item'; id: string } // remove a tracker entry that was added
  | { t: 'item_update'; id: string; patch: { status: Item['status'] } } // put a status back
  | { t: 'file'; id: string }; // remove a saved attachment

const str = (v: unknown, max = 200) => typeof v === 'string' && v.length > 0 && v.length <= max;
const slugOk = (v: unknown) => typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v);

export function cleanUndo(raw: unknown): UndoOp[] {
  if (!Array.isArray(raw)) return [];
  const out: UndoOp[] = [];
  for (const o of raw.slice(0, 30) as Record<string, unknown>[]) {
    if (!o || typeof o !== 'object') continue;
    if ((o.t === 'task' || o.t === 'note' || o.t === 'done') && typeof o.mode === 'string' && isMode(o.mode) && slugOk(o.slug) && str(o.id, 80))
      out.push({ t: o.t, mode: o.mode, slug: o.slug as string, id: o.id as string });
    else if ((o.t === 'item' || o.t === 'file') && str(o.id, 400)) out.push({ t: o.t, id: o.id as string });
    else if (o.t === 'item_update' && str(o.id, 80) && o.patch && typeof o.patch === 'object') {
      const s = (o.patch as { status?: unknown }).status;
      out.push({ t: 'item_update', id: o.id as string, patch: { status: typeof s === 'string' ? s.slice(0, 20) : null } });
    }
  }
  return out;
}

export async function applyUndo(store: Store, ops: UndoOp[]) {
  if (!(await store.canWrite())) throw new Error('View-only access can’t undo.');
  const modes = await store.allowedModes();
  let done = 0;
  // Reverse order: undo the last thing first.
  for (const op of [...ops].reverse()) {
    try {
      if ('mode' in op && !modes.includes(op.mode)) continue;
      if (op.t === 'task') await store.deleteTask(op.mode, op.slug, op.id);
      else if (op.t === 'note') await store.deleteNote(op.mode, op.slug, op.id);
      else if (op.t === 'done') await store.setTaskDone(op.mode, op.slug, op.id, false);
      else if (op.t === 'item') await store.deleteItem(op.id);
      else if (op.t === 'item_update') await store.updateItem(op.id, op.patch);
      else if (op.t === 'file') await store.deleteAttachment(op.id);
      done++;
    } catch (e) {
      console.error('[undo]', op, e);
    }
  }
  return done;
}
