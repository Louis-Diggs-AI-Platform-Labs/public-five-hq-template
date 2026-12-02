-- F.I.V.E. HQ — cloud mode schema.
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run.
-- Every table is protected by Row Level Security: people only see workspaces
-- they belong to, and only the modes (personal / business) they were given.

create extension if not exists pgcrypto;

-- ── Workspaces & membership ────────────────────────────────────────────
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor','viewer')),
  modes text[] not null default array['personal','business'],
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null default 'editor' check (role in ('editor','viewer')),
  modes text[] not null default array['personal','business'],
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);

-- ── Content ────────────────────────────────────────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  mode text not null check (mode in ('personal','business')),
  slug text not null,
  title text not null,
  summary text not null default '',
  context text not null default '',
  created_at timestamptz not null default now(),
  unique (workspace_id, mode, slug)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  mode text not null,
  text text not null,
  done boolean not null default false,
  due date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  mode text not null,
  date date not null default current_date,
  text text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.inbox (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  text text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Conversations with K.I.N. are private to the person who had them.
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  text text not null,
  mode text,
  category text,
  created_at timestamptz not null default now()
);

create index if not exists tasks_cat_idx on public.tasks(category_id);
create index if not exists notes_cat_idx on public.notes(category_id);
create index if not exists messages_ws_user_idx on public.messages(workspace_id, user_id, created_at);

-- ── Access helpers ─────────────────────────────────────────────────────
create or replace function public.can_read(ws uuid, m text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_members
    where workspace_id = ws and user_id = auth.uid() and (m is null or m = any(modes))
  );
$$;

create or replace function public.can_write(ws uuid, m text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from workspace_members
    where workspace_id = ws and user_id = auth.uid()
      and role in ('owner','editor') and (m is null or m = any(modes))
  );
$$;

create or replace function public.is_owner(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspaces where id = ws and owner_id = auth.uid());
$$;

-- ── Row Level Security ─────────────────────────────────────────────────
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.inbox enable row level security;
alter table public.messages enable row level security;

drop policy if exists ws_read on public.workspaces;
create policy ws_read on public.workspaces for select using (public.can_read(id, null));
drop policy if exists ws_update on public.workspaces;
create policy ws_update on public.workspaces for update using (owner_id = auth.uid());

drop policy if exists members_read on public.workspace_members;
create policy members_read on public.workspace_members for select
  using (user_id = auth.uid() or public.is_owner(workspace_id));
drop policy if exists members_owner_write on public.workspace_members;
create policy members_owner_write on public.workspace_members for all
  using (public.is_owner(workspace_id)) with check (public.is_owner(workspace_id));

drop policy if exists invites_owner on public.workspace_invites;
create policy invites_owner on public.workspace_invites for all
  using (public.is_owner(workspace_id)) with check (public.is_owner(workspace_id));

drop policy if exists cat_read on public.categories;
create policy cat_read on public.categories for select using (public.can_read(workspace_id, mode));
drop policy if exists cat_write on public.categories;
create policy cat_write on public.categories for all
  using (public.can_write(workspace_id, mode)) with check (public.can_write(workspace_id, mode));

drop policy if exists task_read on public.tasks;
create policy task_read on public.tasks for select using (public.can_read(workspace_id, mode));
drop policy if exists task_write on public.tasks;
create policy task_write on public.tasks for all
  using (public.can_write(workspace_id, mode)) with check (public.can_write(workspace_id, mode));

drop policy if exists note_read on public.notes;
create policy note_read on public.notes for select using (public.can_read(workspace_id, mode));
drop policy if exists note_write on public.notes;
create policy note_write on public.notes for all
  using (public.can_write(workspace_id, mode)) with check (public.can_write(workspace_id, mode));

drop policy if exists inbox_rw on public.inbox;
create policy inbox_rw on public.inbox for all
  using (public.can_write(workspace_id, null)) with check (public.can_write(workspace_id, null));

drop policy if exists msg_own on public.messages;
create policy msg_own on public.messages for all
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_read(workspace_id, null));

-- ── New user: own workspace + starter categories + accept any invites ──
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare ws uuid;
begin
  insert into workspaces (name, owner_id)
    values (coalesce(split_part(new.email, '@', 1), 'My') || '''s F.I.V.E. HQ', new.id)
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

  -- Accept invitations sent to this email
  insert into workspace_members (workspace_id, user_id, role, modes)
    select workspace_id, new.id, role, modes from workspace_invites where lower(email) = lower(new.email)
    on conflict do nothing;
  delete from workspace_invites where lower(email) = lower(new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Existing users who are invited later: call this after login to pick up invites.
create or replace function public.accept_my_invites()
returns int language plpgsql security definer set search_path = public as $$
declare n int; my_email text;
begin
  select email into my_email from auth.users where id = auth.uid();
  insert into workspace_members (workspace_id, user_id, role, modes)
    select workspace_id, auth.uid(), role, modes from workspace_invites where lower(email) = lower(my_email)
    on conflict (workspace_id, user_id) do update set modes = excluded.modes, role = excluded.role;
  get diagnostics n = row_count;
  delete from workspace_invites where lower(email) = lower(my_email);
  return n;
end;
$$;
grant execute on function public.accept_my_invites() to authenticated;
