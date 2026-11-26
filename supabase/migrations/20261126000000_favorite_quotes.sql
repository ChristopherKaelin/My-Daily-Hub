-- Tool 9: Favorite Quotes
-- Each user can store up to 100 favorite quotes.

create table if not exists public.favorite_quotes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  quote_text  text not null check (char_length(quote_text) between 1 and 500),
  author      text check (author is null or char_length(author) between 1 and 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists favorite_quotes_user_created
  on public.favorite_quotes (user_id, created_at desc);

alter table public.favorite_quotes enable row level security;

create policy "Users manage their own quotes"
  on public.favorite_quotes
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger set_updated_at_favorite_quotes
  before update on public.favorite_quotes
  for each row execute function public.update_updated_at_column();

-- Enforce the 100-quote limit at the database level
create or replace function public.check_favorite_quotes_limit()
  returns trigger
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  if (
    select count(*)
    from public.favorite_quotes
    where user_id = new.user_id
  ) >= 100 then
    raise exception 'Favorite quotes limit of 100 reached.';
  end if;
  return new;
end;
$$;

create trigger enforce_favorite_quotes_limit
  before insert on public.favorite_quotes
  for each row execute function public.check_favorite_quotes_limit();
