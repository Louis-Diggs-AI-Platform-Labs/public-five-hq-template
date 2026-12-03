// "Start over": clears your F.I.V.E. HQ so you can begin fresh.
//
// Always cleared:  tasks, notes, trackers (bills, countdowns, disputes, checklists, ideas),
//                  saved files, the Inbox, and K.I.N. conversations (everyone's, in this F.I.V.E. HQ).
// Areas:           'keep'    → your areas stay (names, descriptions and Context), just emptied.
//                  'starter' → every area is removed and the 11 starter areas come back.
// Never touched:   logins, people you share with and their access, settings (model, name,
//                  time zone, voice, demo link) and the cost history.
import type { Mode } from './config';

export type ResetAreas = 'keep' | 'starter';

export const STARTER_AREAS: { mode: Mode; slug: string; title: string; summary: string }[] = [
  { mode: 'personal', slug: 'home', title: 'Home & Bills', summary: 'Running the house, bills, and lowering monthly costs' },
  { mode: 'personal', slug: 'family', title: 'Family', summary: 'People, birthdays, plans and family logistics' },
  { mode: 'personal', slug: 'home-buying', title: 'Home Buying', summary: 'Saving, pre-approval, house hunting and closing' },
  { mode: 'personal', slug: 'credit-repair', title: 'Credit Repair', summary: 'Credit reports, disputes, utilization and score goals' },
  { mode: 'personal', slug: 'kids-schedule', title: 'Kids Schedule', summary: 'School, activities, pickups and appointments' },
  { mode: 'personal', slug: 'trips', title: 'Trips', summary: 'Upcoming travel: bookings, packing and budgets' },
  { mode: 'business', slug: 'company', title: 'Company', summary: 'Mission, structure, legal and admin' },
  { mode: 'business', slug: 'operations', title: 'Operations', summary: 'Tools, processes and weekly running of the business' },
  { mode: 'business', slug: 'ideas', title: 'Ideas', summary: 'Raw ideas waiting to be judged' },
  { mode: 'business', slug: 'finance', title: 'Finance', summary: 'Revenue, costs, taxes and funding' },
  { mode: 'business', slug: 'marketing', title: 'Marketing', summary: 'Content, audience and growth' },
];

/** The words the owner must type to confirm. */
export const RESET_CONFIRM = 'START OVER';
