-- Pendura — theory ("código") study progress (PENDURA.md §4.13).
--
-- Design: the question bank ships inside the app (offline-first), so the server holds NO question
-- content and NO answer keys. It only stores each learner's own progress so it follows them across
-- devices. Every table is private to its owner (RLS); nothing here is readable by other users, and
-- everything is removed with the account (on delete cascade from profiles → auth.users).
--
-- Not included on purpose: a weekly league. XP is computed on the device, so a public ranking would
-- be trivially cheatable. It needs server-side scoring and an explicit opt-in (GDPR) — later.

-- ─── Progress tables ───────────────────────────────────────────────────────────────────────
create table public.theory_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  xp int not null default 0 check (xp >= 0),
  daily_goal int not null default 50 check (daily_goal in (20, 50, 100, 150)),
  current_streak int not null default 0 check (current_streak >= 0),
  longest_streak int not null default 0 check (longest_streak >= 0),
  last_goal_date date,
  feedback text not null default 'instant' check (feedback in ('instant', 'end')),
  updated_at timestamptz not null default now()
);

-- Spaced repetition (Leitner boxes 1–5) per learner and question.
create table public.theory_cards (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null check (length(question_id) between 1 and 64),
  box smallint not null default 1 check (box between 1 and 5),
  due_at timestamptz not null default now(),
  seen int not null default 0 check (seen >= 0),
  correct int not null default 0 check (correct >= 0 and correct <= seen),
  favorite boolean not null default false,
  last_answered_at timestamptz,
  last_rewarded_day date,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index theory_cards_due on public.theory_cards (user_id, due_at);

create table public.theory_sessions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null check (length(id) between 1 and 64),         -- client-generated, stable offline
  mode text not null check (mode in ('daily', 'exam', 'topic', 'fixed', 'missed', 'unanswered', 'favorites', 'blitz')),
  topic text check (length(topic) <= 64),
  fixed_test int check (fixed_test >= 0),
  question_ids text[] not null check (cardinality(question_ids) between 1 and 200),
  started_at timestamptz not null,
  finished_at timestamptz,
  correct int not null default 0 check (correct >= 0),
  wrong int not null default 0 check (wrong >= 0),
  passed boolean,
  xp int not null default 0 check (xp >= 0),
  primary key (user_id, id)
);
create index theory_sessions_recent on public.theory_sessions (user_id, started_at desc);

create table public.theory_answers (
  user_id uuid not null,
  session_id text not null,
  question_id text not null check (length(question_id) between 1 and 64),
  chosen text not null check (chosen in ('a', 'b', 'c', 'd')),
  correct boolean not null,
  xp int not null default 0 check (xp >= 0),
  created_at timestamptz not null,
  primary key (user_id, session_id, question_id),
  foreign key (user_id, session_id) references public.theory_sessions (user_id, id) on delete cascade
);

create table public.theory_daily_xp (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  xp int not null default 0 check (xp >= 0),
  primary key (user_id, day)
);

-- Achievement ids live in the app (packages/shared); the server just records what was unlocked.
create table public.theory_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null check (achievement_id ~ '^[a-z0-9_]{1,40}$'),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- ─── Row Level Security: each learner reads and writes only their own rows ─────────────────
alter table public.theory_profiles enable row level security;
alter table public.theory_cards enable row level security;
alter table public.theory_sessions enable row level security;
alter table public.theory_answers enable row level security;
alter table public.theory_daily_xp enable row level security;
alter table public.theory_achievements enable row level security;

create policy "own theory profile" on public.theory_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own theory cards" on public.theory_cards
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own theory sessions" on public.theory_sessions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own theory answers" on public.theory_answers
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own theory daily xp" on public.theory_daily_xp
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own theory achievements" on public.theory_achievements
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- No access for the anonymous role.
revoke all on public.theory_profiles, public.theory_cards, public.theory_sessions,
  public.theory_answers, public.theory_daily_xp, public.theory_achievements from anon;

-- Keep updated_at honest: it is set by the server, never trusted from the client.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger theory_profiles_touch before insert or update on public.theory_profiles
  for each row execute function public.touch_updated_at();
create trigger theory_cards_touch before insert or update on public.theory_cards
  for each row execute function public.touch_updated_at();
