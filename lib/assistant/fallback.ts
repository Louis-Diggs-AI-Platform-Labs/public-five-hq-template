// Offline mode: used when no ANTHROPIC_API_KEY is set (e.g. someone trying the
// template). It can't answer questions, but it still files what you say by
// matching keywords to category names, so the routing demo works for free.
import type { Category } from '../store/types';
import type { Action } from './brain';

const EXTRA_KEYWORDS: Record<string, string[]> = {
  home: ['bill', 'bills', 'electric', 'water', 'internet', 'utility', 'insurance', 'repair', 'rent', 'cable', 'phone plan'],
  family: ['wife', 'husband', 'mom', 'dad', 'birthday', 'anniversary', 'family'],
  'home-buying': ['mortgage', 'lender', 'pre-approval', 'preapproval', 'realtor', 'down payment', 'closing', 'house'],
  'credit-repair': ['credit', 'score', 'dispute', 'bureau', 'equifax', 'experian', 'transunion', 'utilization'],
  'kids-schedule': ['school', 'practice', 'pickup', 'recital', 'dance', 'class', 'teacher', 'kids'],
  trips: ['trip', 'flight', 'hotel', 'vacation', 'travel', 'passport', 'airbnb'],
  ideas: ['idea', 'what if', 'concept', 'maybe we could'],
  finance: ['revenue', 'invoice', 'tax', 'expense', 'budget', 'funding', 'grant'],
  marketing: ['post', 'content', 'video', 'audience', 'followers', 'campaign', 'newsletter'],
  operations: ['process', 'tool', 'deploy', 'supabase', 'vercel', 'github', 'workflow'],
  company: ['llc', 'legal', 'contract', 'ein', 'registered agent', 'annual report'],
};

const TASK_WORDS = /\b(remind me|i need to|need to|have to|gotta|todo|to-do|don't forget|make sure|schedule|call|email|pay|book|buy|renew|cancel|sign up)\b/i;

export function fallbackReply(message: string, cats: Category[]) {
  const text = message.trim();
  const lower = ' ' + text.toLowerCase() + ' ';
  let best: { c: Category; score: number } | null = null;
  for (const c of cats) {
    const words = [
      ...c.slug.split('-'),
      ...c.title.toLowerCase().split(/\W+/),
      ...(EXTRA_KEYWORDS[c.slug] || []),
    ].filter((w) => w.length > 2);
    const score = words.reduce((s, w) => s + (lower.includes(w) ? (w.includes(' ') ? 2 : 1) : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { c, score };
  }

  const isQuestion = /\?\s*$/.test(text) || /^(what|how|why|when|where|who|can|should|is|are|do)\b/i.test(text);
  const note =
    ' (Offline mode: add an ANTHROPIC_API_KEY to get real answers and smarter filing.)';

  if (isQuestion && !TASK_WORDS.test(text)) {
    return {
      reply: `I can file things without a brain attached, but I can't answer questions yet.${note}`,
      topic_mode: best?.c.mode || 'none',
      topic_category: best?.c.slug || '',
      actions: [] as Action[],
    };
  }

  const type: Action['type'] = TASK_WORDS.test(text) ? 'add_task' : 'add_note';
  if (!best) {
    return {
      reply: `Got it — I wasn't sure where that goes, so it's in your Inbox.${note}`,
      topic_mode: 'none',
      topic_category: '',
      actions: [{ type: 'inbox', text } as Action],
    };
  }
  const clean =
    type === 'add_task'
      ? text.replace(/^(please\s+)?(remind me to|i need to|need to|i have to|have to|gotta|don't forget to|make sure (to|i))\s+/i, '').replace(/^\w/, (c) => c.toUpperCase())
      : text;
  return {
    reply: `Filed as a ${type === 'add_task' ? 'task' : 'note'} under ${best.c.mode === 'personal' ? 'Personal' : 'Business'} › ${best.c.title}.${note}`,
    topic_mode: best.c.mode,
    topic_category: best.c.slug,
    actions: [{ type, mode: best.c.mode, category: best.c.slug, text: clean } as Action],
  };
}
