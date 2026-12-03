// Every ⓘ button in the app reads from this list. Keep each meaning short
// (one or two sentences). `doc` links to the full explanation in /docs.

export interface GlossaryItem {
  term: string;
  short: string;
  doc?: string; // docs slug
}

export const glossary: Record<string, GlossaryItem> = {
  five: {
    term: 'F.I.V.E. HQ',
    short: 'Family · Innovation · Ventures · Enterprise. One home base for family life and business, run by your assistant K.I.N.',
    doc: 'overview',
  },
  assistant: {
    term: 'K.I.N.',
    short:
      'Knowledge · Insight · Next-steps. Your assistant: talk or type about anything; it answers and files tasks, notes and ideas into the right place on its own.',
    doc: 'assistant',
  },
  countdowns: {
    term: 'Countdowns',
    short: 'Days until the big things: trips, closing day, launches, birthdays. Tell K.I.N. (“beach trip June 3”) or tap + Add.',
    doc: 'trackers',
  },
  money: {
    term: 'Money snapshot',
    short: 'Bills you send K.I.N. (photo or typed) added up by month. It flags any bill that went up from last month and bills due this week.',
    doc: 'trackers',
  },
  disputes: {
    term: 'Credit disputes',
    short: 'Log each dispute and the date you sent it. Bureaus generally have 30 days to investigate; you get an alert if there’s no answer by then.',
    doc: 'trackers',
  },
  checklist: {
    term: 'Checklist',
    short: 'Step-by-step progress for a big goal (home buying, credit repair, a trip). Tick steps here or just tell K.I.N. what you finished.',
    doc: 'trackers',
  },
  ideaScore: {
    term: 'Idea scorecard',
    short: 'K.I.N. scores each business idea 1–5 on impact, effort and cost and ranks them (0–100). Impact counts double; low effort and cost score higher.',
    doc: 'trackers',
  },
  board: {
    term: 'Family board',
    short: 'A big, read-only screen for a kitchen tablet or TV: today, countdowns, this week and progress. Personal side only; refreshes itself.',
    doc: 'trackers',
  },
  search: {
    term: 'Search',
    short: 'Finds anything saved: tasks, notes, files, trackers, categories and your conversations with K.I.N.',
    doc: 'dashboard',
  },
  costSplit: {
    term: 'Personal vs Business cost',
    short: 'Claude cost split by which side each message was about, so business spend can be tracked separately (e.g. for your company’s books).',
    doc: 'costs',
  },
  installApp: {
    term: 'Install as an app',
    short: 'Adds F.I.V.E. HQ to your home screen or dock so it opens full screen like an app. Free; it’s the same website.',
    doc: 'dashboard',
  },
  demoMode: {
    term: 'Demo mode',
    short: 'Shows sample data for an imaginary family and business, never yours. Use it to show F.I.V.E. HQ to friends or business contacts.',
    doc: 'demo',
  },
  startOver: {
    term: 'Start over',
    short: 'Owner only. Clears tasks, notes, trackers, files, Inbox and K.I.N. chats so you can begin fresh. Logins, people, settings and cost history stay. It can’t be undone.',
    doc: 'data',
  },
  undo: {
    term: 'Undo',
    short: 'Removes what K.I.N. just filed from that reply (tasks, notes, trackers, saved files). New categories stay.',
    doc: 'assistant',
  },
  attachments: {
    term: 'Attachments',
    short:
      'Tap 📎 (or paste/drop) to add photos, screenshots, PDFs or text files. K.I.N. reads them, files what matters (amounts, dates, names) and saves the original in that category’s Files.',
    doc: 'assistant',
  },
  music: {
    term: 'Background music',
    short: 'Soft R&B lofi made live in your browser (original, royalty-free). Plays on each visit (from your first tap); Stop lasts until you leave. Dips while you talk or K.I.N. speaks.',
    doc: 'dashboard',
  },
  dailyLimit: {
    term: 'Daily message limit',
    short: 'The most messages each person can send K.I.N. in 24 hours. Keeps the owner’s Claude bill predictable. 0 = no limit.',
    doc: 'security',
  },
  emailMe: {
    term: 'Email me',
    short: 'Send a K.I.N. reply to your inbox, and get a daily brief email. Optional: needs a free Resend account (see Docs).',
    doc: 'email',
  },
  cost: {
    term: 'What K.I.N. costs',
    short:
      'K.I.N. runs on the Claude API, which is pay-per-use. Each reply shows an estimate; Settings shows this month’s total. Hosting and database are free tiers.',
    doc: 'costs',
  },
  model: {
    term: 'Model',
    short: 'Which Claude model is K.I.N.’s brain. Haiku is the cheapest and handles everyday use well; Sonnet and Opus cost more but reason more deeply.',
    doc: 'costs',
  },
  webSearch: {
    term: 'Web search',
    short: 'Lets K.I.N. look things up online for current facts. Off by default; each search costs about 1¢ on top of normal usage.',
    doc: 'costs',
  },
  usage: {
    term: 'Usage',
    short: 'How many messages K.I.N. answered this month and the estimated cost, worked out from the token counts the API reports and published prices.',
    doc: 'costs',
  },
  backup: {
    term: 'Backup',
    short: 'A single file with everything you can see. The free database plan has no automatic backups, so download one now and then.',
    doc: 'data',
  },
  demo: {
    term: 'Demo mode',
    short: 'No database is connected, so anything you add is temporary and disappears. Connect Supabase in Setup to keep your data.',
    doc: 'go-live',
  },
  commandCenter: {
    term: 'Command Center',
    short: 'Your home screen: K.I.N. in the middle, with what’s due, alerts, active tasks and both sides of your life around it.',
    doc: 'dashboard',
  },
  upcoming: {
    term: 'Coming up',
    short: 'Your next dated tasks across Personal and Business, soonest first.',
    doc: 'dashboard',
  },
  alerts: {
    term: 'Alerts',
    short: 'Things that need you: overdue tasks, Inbox items to sort, and setup problems.',
    doc: 'dashboard',
  },
  quick: {
    term: 'Quick actions',
    short: 'One-tap requests to K.I.N. — a daily brief, overdue check, week plan, inbox sort — or jump-starts like capturing an idea.',
    doc: 'dashboard',
  },
  kinVisual: {
    term: 'K.I.N.’s star',
    short:
      'K.I.N. is drawn as a star being born. Idle = drifting dust · Listening = blue/violet nebula · Thinking = collapsing white-hot core · Speaking = a living star that pulses with its voice.',
    doc: 'assistant',
  },
  mode: {
    term: 'Mode (Personal / Business)',
    short: 'The two halves of your F.I.V.E. HQ. Switching modes shows only that side’s categories, so home and work stay separate.',
    doc: 'dashboard',
  },
  category: {
    term: 'Category',
    short: 'One area of life or business (e.g. Credit Repair, Marketing). Each has context, tasks, notes and a conversation history.',
    doc: 'dashboard',
  },
  context: {
    term: 'Context',
    short: 'The standing facts, goals and rules for a category. K.I.N. and Claude Code read it before answering about that area.',
    doc: 'data',
  },
  tasks: {
    term: 'Tasks',
    short: 'Things to do. Can have a due date. Tick the box when done, or just tell K.I.N. “I finished …”.',
    doc: 'dashboard',
  },
  notes: {
    term: 'Notes',
    short: 'A dated log of decisions, facts, numbers and ideas. Newest at the bottom; nothing gets overwritten.',
    doc: 'dashboard',
  },
  inbox: {
    term: 'Inbox',
    short: 'Where things land when K.I.N. can’t tell which category they belong to. Sort it during your weekly review.',
    doc: 'data',
  },
  conversations: {
    term: 'Conversation history',
    short: 'Past chats with K.I.N. about this category, saved automatically based on the topic.',
    doc: 'assistant',
  },
  overdue: {
    term: 'Overdue',
    short: 'Open tasks whose due date has passed.',
  },
  dueSoon: {
    term: 'Due this week',
    short: 'Open tasks due in the next 7 days.',
  },
  voiceIn: {
    term: 'Voice input',
    short: 'Tap the mic and speak. Uses your browser’s built-in speech recognition (best in Chrome, Edge or Safari).',
    doc: 'assistant',
  },
  handsFree: {
    term: 'Hands-free',
    short: 'Keeps the mic listening after each reply, so you can just keep talking like a conversation.',
    doc: 'assistant',
  },
  voiceOut: {
    term: 'Voice replies',
    short: 'Reads K.I.N.’s answers out loud. Free browser voice by default; optional premium voice with ElevenLabs.',
    doc: 'assistant',
  },
  storage: {
    term: 'Storage: Local vs Cloud',
    short:
      'Local = markdown files in vault/ on your computer (Claude Code reads the same files). Cloud = Supabase database, needed for logins and sharing.',
    doc: 'data',
  },
  sharing: {
    term: 'Sharing',
    short: 'Invite someone by email. Choose Personal, Business or both, and whether they can edit or only view. Needs cloud mode.',
    doc: 'sharing',
  },
  login: {
    term: 'Your login',
    short: 'Who is signed in on this device. Set your password here, or sign out to switch people. Each device signs in separately.',
    doc: 'sharing',
  },
  workspace: {
    term: 'Workspace',
    short: 'One complete F.I.V.E. HQ. You own one; people who share theirs with you appear here too, and you can switch between them.',
    doc: 'sharing',
  },
  vault: {
    term: 'Vault',
    short: 'The vault/ folder: your real data as plain markdown. Private, never committed to GitHub.',
    doc: 'data',
  },
  claudeCode: {
    term: 'Claude Code',
    short:
      'Anthropic’s coding agent, running in your terminal or Cursor. In this repo it acts as a second brain using slash commands like /brief and /capture.',
    doc: 'claude-code',
  },
  template: {
    term: 'Template',
    short: 'A copy of this project with no personal data, made by `npm run make-template`, safe to push to a public GitHub.',
    doc: 'template',
  },
  offline: {
    term: 'Offline mode',
    short: 'No Anthropic API key set. K.I.N. can still file by keyword but can’t answer questions.',
    doc: 'setup',
  },
};
