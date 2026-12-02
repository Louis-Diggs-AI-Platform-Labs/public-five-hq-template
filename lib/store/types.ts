import type { Mode } from '../config';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  due?: string; // YYYY-MM-DD
}

export interface Note {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
}

export interface CategorySummary {
  mode: Mode;
  slug: string;
  title: string;
  summary: string;
  openTasks: number;
  overdue: number;
  dueSoon: number; // within 7 days
}

export interface Category extends CategorySummary {
  context: string; // markdown body of CONTEXT.md (after title + summary)
  tasks: Task[];
  notes: Note[];
}

export interface LogEntry {
  at: string; // ISO timestamp
  role: 'user' | 'assistant';
  text: string;
  mode?: Mode;
  category?: string;
}

export interface Workspace {
  id: string;
  name: string;
  role: 'owner' | 'editor' | 'viewer';
  modes: Mode[];
}

/**
 * Every storage backend (local markdown files or Supabase) implements this.
 * The UI and K.I.N. only ever talk to this interface.
 */
export interface Store {
  kind: 'local' | 'cloud';
  /** Which modes the current user may see (shared users can be limited to one). */
  allowedModes(): Promise<Mode[]>;
  canWrite(): Promise<boolean>;
  /** Standing rules for a whole mode (vault/<mode>/CONTEXT.md). */
  modeContext(mode: Mode): Promise<string>;
  listCategories(mode?: Mode): Promise<CategorySummary[]>;
  getCategory(mode: Mode, slug: string): Promise<Category | null>;
  createCategory(mode: Mode, slug: string, title: string, summary: string): Promise<void>;
  addTask(mode: Mode, slug: string, text: string, due?: string): Promise<Task>;
  setTaskDone(mode: Mode, slug: string, id: string, done: boolean): Promise<void>;
  addNote(mode: Mode, slug: string, text: string, date?: string): Promise<Note>;
  addInbox(text: string): Promise<void>;
  readInbox(): Promise<{ date: string; text: string }[]>;
  appendLog(entries: LogEntry[]): Promise<void>;
  readLog(filter?: { mode?: Mode; category?: string; limit?: number }): Promise<LogEntry[]>;
}
