-- F.I.V.E. HQ — trackers (bills, countdowns, credit disputes, checklist steps, idea scores)
-- and Personal/Business cost split. Safe to run more than once.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  kind text not null check (kind in ('bill', 'countdown', 'dispute', 'step', 'idea')),
  mode text not null check (mode in ('personal', 'business')),
  category text,
  title text not null,
  date date,
  amount numeric(12, 2),
  status text,
  data jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists items_ws_kind_idx on public.items(workspace_id, kind, mode, date);
alter table public.items enable row level security;

drop policy if exists items_read on public.items;
create policy items_read on public.items for select
  using (public.can_read(workspace_id, mode));
drop policy if exists items_insert on public.items;
create policy items_insert on public.items for insert
  with check (created_by = auth.uid() and public.can_write(workspace_id, mode));
drop policy if exists items_update on public.items;
create policy items_update on public.items for update
  using (public.can_write(workspace_id, mode)) with check (public.can_write(workspace_id, mode));
drop policy if exists items_delete on public.items;
create policy items_delete on public.items for delete
  using (public.can_write(workspace_id, mode));

-- Which side each K.I.N. message was about, so Personal and Business costs can be shown separately.
alter table public.usage add column if not exists mode text;

-- Record this update so the Setup page knows it's done.
insert into public.five_migrations (name) values ('0004_trackers') on conflict do nothing;
