-- Event habits: a fourth tracking mode with no goal or target

-- 1. Allow the new mode (both checks on habits need widening)
alter table habits drop constraint habits_tracking_mode_check;
alter table habits add constraint habits_tracking_mode_check
  check (tracking_mode in ('boolean', 'frequency', 'cumulative', 'event'));

alter table habits drop constraint habits_check;
alter table habits add constraint habits_check
  check (
    (tracking_mode in ('boolean', 'frequency', 'event')
      and unit is null and increment_amount is null)
    or tracking_mode = 'cumulative'
  );

-- 2. One row per occurrence
create table event_occurrences (
  id          uuid primary key default gen_random_uuid(),
  habit_id    uuid not null references habits(id),
  event_date  date not null,
  note        text check (note is null or char_length(note) between 1 and 100),
  created_at  timestamptz not null default now()
);

create index idx_event_occurrences_habit_date
  on event_occurrences (habit_id, event_date);

alter table event_occurrences enable row level security;

create policy "Users manage own event occurrences"
  on event_occurrences for all
  using (exists (select 1 from habits
    where habits.id = event_occurrences.habit_id and habits.user_id = auth.uid()))
  with check (exists (select 1 from habits
    where habits.id = event_occurrences.habit_id and habits.user_id = auth.uid()
      and habits.tracking_mode = 'event'));

-- 3. Only the note can be edited
revoke update on event_occurrences from anon, authenticated;
grant update (note) on event_occurrences to authenticated;

-- 4. Event habits can't have goals
create function block_goals_on_event_habits()
  returns trigger
  language plpgsql
  set search_path = public
as $$
begin
  if exists (select 1 from habits
             where id = new.habit_id and tracking_mode = 'event') then
    raise exception 'Event habits cannot have goals.';
  end if;
  return new;
end;
$$;

create trigger enforce_no_goals_on_event_habits
  before insert or update on goals
  for each row execute function block_goals_on_event_habits();
