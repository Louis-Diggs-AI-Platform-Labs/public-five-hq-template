import type { Mode } from '../config';
import type { AppSettings } from '../settings';
import type { Item, ItemKind, NewItem } from '../items';
export type { Item, ItemKind, NewItem } from '../items';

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

export interface UsageEntry {
  at: string;
  kind: 'assistant' | 'voice';
  model?: string;
  inputTokens: number;
  outputTokens: number;
  webSearches: number;
  characters: number;
  costUsd: number;
  mode?: Mode | null; // which side the message was about (for separate Personal / Business costs)
}

export interface UsageSummary {
  since: string;
  messages: number;
  inputTokens: number;
  outputTokens: number;
  webSearches: number;
  voiceCharacters: number;
  costUsd: number;
  byModel: { model: string; messages: number; costUsd: number }[];
  byMode: { mode: Mode | 'general'; messages: number; costUsd: number }[];
}

export interface SearchHit {
  type: 'task' | 'note' | 'file' | 'chat' | 'item' | 'category';
  title: string;
  detail?: string;
  date?: string;
  href: string;
  mode?: Mode | null;
}

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  createdAt: string;
  summary: string;
  mode?: Mode | null;
  category?: string | null;
}

export interface NewAttachment {
  mode?: Mode | null;
  category?: string | null;
  name: string;
  mime: string;
  bytes: Buffer;
  summary: string;
}

export interface Me {
  name: string;
  email: string;
  isOwner: boolean;
  /** A demo visitor looking at sample data. */
  demo?: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  role: 'owner' | 'editor' | 'viewer';
  modes: Mode[];
  settings?: Partial<AppSettings>;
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
  /** Settings changeable in the app (model, web search, name, time zone). */
  getSettings(): Promise<AppSettings>;
  saveSettings(patch: Partial<AppSettings>): Promise<void>;
  recordUsage(entry: UsageEntry): Promise<void>;
  usageSummary(sinceIso: string): Promise<UsageSummary>;
  /** Who is using the app right now (for greetings and permissions). */
  me(): Promise<Me>;
  /** K.I.N. messages this person sent in the last 24 hours (for the daily limit). */
  messagesToday(): Promise<number>;
  saveAttachment(a: NewAttachment): Promise<Attachment>;
  listAttachments(filter: { mode?: Mode | null; category?: string | null; limit?: number }): Promise<Attachment[]>;
  deleteAttachment(id: string): Promise<void>;
  /** For Undo. */
  deleteTask(mode: Mode, slug: string, id: string): Promise<void>;
  deleteNote(mode: Mode, slug: string, id: string): Promise<void>;
  /** Trackers: bills, countdowns, disputes, checklist steps, ideas. */
  listItems(filter?: { kind?: ItemKind; mode?: Mode; category?: string | null; limit?: number }): Promise<Item[]>;
  addItem(item: NewItem): Promise<Item>;
  updateItem(id: string, patch: Partial<Pick<Item, 'title' | 'date' | 'amount' | 'status' | 'data' | 'category'>>): Promise<Item | null>;
  deleteItem(id: string): Promise<void>;
  /** Owner only: clear everything and start fresh (see lib/reset.ts for exactly what's kept). */
  resetAll(areas: 'keep' | 'starter'): Promise<void>;
  /** Search tasks, notes, files, trackers, categories and your chats. */
  search(q: string): Promise<SearchHit[]>;
  /** Returns a short-lived URL (cloud) or the bytes (local). */
  openAttachment(id: string): Promise<{ name: string; mime: string; url?: string; bytes?: Buffer } | null>;
}
