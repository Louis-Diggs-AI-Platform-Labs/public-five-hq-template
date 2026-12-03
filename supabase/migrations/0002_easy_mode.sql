-- F.I.V.E. HQ — Easy Mode update. Safe to run more than once.
--  • Closed by default: only the FIRST person to sign up gets a workspace (the owner).
--    Everyone else gets in only when the owner adds or invites them.
--  • Workspace settings (K.I.N.'s model, web search, your name, time zone) live in the database,
--    so you can change them in the app without redeploying.
--  • A usage log so the app can show what K.I.N. actually costs you.

create table if not exists public.five_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);
alter table public.five_migrations enable row level security; -- no policies: app users can't read or write it

alter table public.workspaces add column if not exists settings jsonb not null default '{}'::jsonb;

create table if not exists public.usage (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  at timestamptz not null default now(),
  kind text not null default 'assistant' check (kind in ('assistant','voice')),
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  web_searches integer not null default 0,
  characters integer not null default 0,
  cost_usd numeric(12,6) not null default 0
);
create index if not exists usage_ws_at_idx on public.usage(workspace_id, at);
alter table public.usage enable row level security;
drop policy if exists usage_read on public.usage;
create policy usage_read on public.usage for select using (public.can_read(workspace_id, null));
drop policy if exists usage_insert on public.usage;
create policy usage_insert on public.usage for insert with check (user_id = auth.uid() and public.can_read(workspace_id, null));

-- New users: a workspace only for the very first user (the owner) — or when created with
-- user metadata own_workspace = true. Invites for the email are always applied.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare ws uuid; first_user boolean;
begin
  select not exists (select 1 from workspaces) into first_user;
  if first_user or coalesce(new.raw_user_meta_data->>'own_workspace', '') = 'true' then
    insert into workspaces (name, owner_id)
      values (coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)) || '''s F.I.V.E. HQ', new.id)
      returning id into ws;
    insert into workspace_members (workspace_id, user_id, role) values (ws, new.id, 'owner');
    insert into categories (workspace_id, mode, slug, title, summary) values
      (ws, 'personal', 'home', 'Home & Bills', 'Running the house, bills, and lowering monthly costs'),
      (ws, 'personal', 'family', 'Family', 'People, birthdays, plans and family logistics'),
      (ws, 'personal', 'home-buying', 'Home Buying', 'Saving, pre-approval, house hunting and closing'),
      (ws, 'personal', 'credit-repair', 'Credit Repair', 'Credit reports, disputes, utilization and score goals'),
      (ws, 'personal', 'kids-schedule', 'Kids Schedule', 'School, activities, pickups and appointments'),
      (ws, 'personal', 'trips', 'Trips', 'Upcoming travel: bookings, packing and budgets'),
      (ws, 'business', 'company', 'Company', 'Mission, structure, legal and admin'),
      (ws, 'business', 'operations', 'Operations', 'Tools, processes and weekly running of the business'),
      (ws, 'business', 'ideas', 'Ideas', 'Raw ideas waiting to be judged'),
      (ws, 'business', 'finance', 'Finance', 'Revenue, costs, taxes and funding'),
      (ws, 'business', 'marketing', 'Marketing', 'Content, audience and growth');
  end if;

  insert into workspace_members (workspace_id, user_id, role, modes)
    select workspace_id, new.id, role, modes from workspace_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from workspace_invites where lower(email) = lower(new.email);
  return new;
end;
$$;

-- Owners can change their workspace settings (name, settings) — already covered by ws_update.

insert into public.five_migrations (name) values ('0001_five_hq'), ('0002_easy_mode') on conflict do nothing;
