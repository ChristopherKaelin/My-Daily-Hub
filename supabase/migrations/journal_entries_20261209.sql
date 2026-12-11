-- Tool 10: Journaling
-- Plain text entries. Content is required (not blank), 2000 characters max.
-- Title is optional; if given it cannot be blank, 100 characters max.

create table if not exists public.journal_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  entry_date  date not null,
  title       text check (title is null or (title ~ '\S' and char_length(title) <= 100)),
  content     text not null check (content ~ '\S' and char_length(content) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists journal_entries_user_date
  on public.journal_entries (user_id, entry_date desc);

alter table public.journal_entries enable row level security;

create policy "Users manage their own journal entries"
  on public.journal_entries
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_updated_at_journal_entries
  before update on public.journal_entries
  for each row execute function public.update_updated_at_column();
