-- F.I.V.E. HQ — attachments (photos, screenshots, PDFs, text files). Safe to run more than once.
-- Files live in a PRIVATE Supabase Storage bucket. The app's server reads and writes them only
-- after checking the person's access, and hands out short-lived download links.

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  mode text,                -- null = Inbox (K.I.N. couldn't tell where it belongs)
  category text,
  name text not null,
  mime text not null,
  size integer not null default 0,
  path text not null,       -- path inside the storage bucket
  summary text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists attachments_ws_cat_idx on public.attachments(workspace_id, mode, category, created_at);
alter table public.attachments enable row level security;

drop policy if exists att_read on public.attachments;
create policy att_read on public.attachments for select
  using (public.can_read(workspace_id, mode));
drop policy if exists att_insert on public.attachments;
create policy att_insert on public.attachments for insert
  with check (created_by = auth.uid() and public.can_write(workspace_id, mode));
drop policy if exists att_delete on public.attachments;
create policy att_delete on public.attachments for delete
  using (public.can_write(workspace_id, mode));

-- Private bucket (only the server key can read/write; no public links).
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit)
      values ('attachments', 'attachments', false, 10485760)
      on conflict (id) do update set public = false;
  end if;
end $$;

-- Per-person daily message limit lives in workspaces.settings (messagesPerDay); usage already logs user_id.
create index if not exists usage_user_at_idx on public.usage(user_id, at);

-- Record this update so the Setup page knows it's done.
insert into public.five_migrations (name) values ('0003_attachments') on conflict do nothing;
