-- Pendura — initial schema (PENDURA.md §9) with Row Level Security on every table (§8).
-- Learners see their own data; tutors see only the learner they are actively linked to.
-- Phase-3 tables (schools, school_students, offers) come in a later migration.

create extension if not exists postgis with schema extensions;

-- ─── Profiles ──────────────────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'tutor', 'school')),
  name text not null default '',
  birth_year int check (birth_year between 1900 and 2100),
  created_at timestamptz not null default now()
);

-- ─── Exam centres and curated data (read-only for clients) ─────────────────────────────────
create table public.exam_centers (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  district text not null,
  location extensions.geography(point, 4326) not null,
  active boolean not null default true
);

create table public.critical_points (
  id uuid primary key default gen_random_uuid(),
  exam_center_id uuid not null references public.exam_centers (id) on delete cascade,
  type text not null check (type in (
    'multi_lane_roundabout', 'mini_roundabout', 'uncontrolled_junction', 'uphill_stop',
    'dangerous_crossing', 'hidden_sign', 'road_narrowing', 'school_zone')),
  name text not null,
  description text not null,
  tip text not null,
  stage int not null check (stage between 1 and 8),
  location extensions.geography(point, 4326) not null,
  photos text[] not null default '{}'
);
create index critical_points_center on public.critical_points (exam_center_id);

create table public.training_routes (
  id uuid primary key default gen_random_uuid(),
  exam_center_id uuid not null references public.exam_centers (id) on delete cascade,
  name text not null,
  distance_m int not null check (distance_m > 0),
  duration_s int not null check (duration_s > 0),
  geometry extensions.geography(linestring, 4326) not null,
  point_ids uuid[] not null default '{}'
);
create index training_routes_center on public.training_routes (exam_center_id);

-- ─── Learners ──────────────────────────────────────────────────────────────────────────────
create table public.students (
  id uuid primary key references public.profiles (id) on delete cascade,
  school_name text,
  school_id uuid,
  exam_center_id uuid references public.exam_centers (id) on delete set null,
  gearbox text not null check (gearbox in ('manual', 'automatic')),
  confidence text not null default 'never' check (confidence in ('never', 'little', 'confident')),
  imt_notified_at date,
  -- DL 112/2026: the exam can be requested 90 days after the IMT notification.
  min_exam_date date generated always as (imt_notified_at + 90) stored,
  current_stage int not null default 1 check (current_stage between 1 and 8),
  plan text not null default 'free' check (plan in ('free', 'complete')),
  purchased_at timestamptz,
  safety_accepted_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.tutor_links (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  tutor_id uuid references public.profiles (id) on delete set null,
  invite_code text unique not null check (invite_code ~ '^[A-Z2-9]{6}$'),
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create index tutor_links_tutor on public.tutor_links (tutor_id) where status = 'active';

-- ─── Practice ──────────────────────────────────────────────────────────────────────────────
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  -- The id generated on the phone: offline sessions sync without duplicates (§4.5).
  client_id text unique not null,
  student_id uuid not null references public.students (id) on delete cascade,
  tutor_id uuid references public.profiles (id) on delete set null,
  kind text not null default 'practice' check (kind in ('practice', 'mock')),
  stage int not null check (stage between 1 and 8),
  route_id uuid references public.training_routes (id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  distance_m int not null default 0 check (distance_m >= 0),
  duration_s int not null default 0 check (duration_s >= 0),
  avg_speed_kmh numeric(5, 1) not null default 0,
  path extensions.geography(linestring, 4326),
  rating_calm int check (rating_calm between 1 and 5),
  rating_control int check (rating_control between 1 and 5),
  rating_attention int check (rating_attention between 1 and 5),
  notes text,
  ai_summary text
);
create index sessions_student_started on public.sessions (student_id, started_at desc);

create table public.session_errors (
  id uuid primary key default gen_random_uuid(),
  client_id text unique not null,
  session_id uuid not null references public.sessions (id) on delete cascade,
  category text not null check (category in (
    'mirrors', 'signalling', 'priority', 'speed', 'lanePosition', 'manoeuvres', 'signsLights', 'pedestrians')),
  severity text not null check (severity in ('minor', 'serious')),
  location extensions.geography(point, 4326),
  created_at timestamptz not null default now()
);
create index session_errors_session on public.session_errors (session_id);

create table public.mock_exams (
  id uuid primary key default gen_random_uuid(),
  client_id text unique not null,
  student_id uuid not null references public.students (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  minor_count int not null check (minor_count >= 0),
  serious_count int not null check (serious_count >= 0),
  result text not null check (result in ('likely_pass', 'at_risk', 'likely_fail')),
  created_at timestamptz not null default now()
);
create index mock_exams_student on public.mock_exams (student_id, created_at desc);

create table public.stage_progress (
  student_id uuid not null references public.students (id) on delete cascade,
  stage int not null check (stage between 1 and 8),
  sessions_done int not null default 0 check (sessions_done >= 0),
  unlocked_at timestamptz,
  completed_at timestamptz,
  primary key (student_id, stage)
);

-- Written only by the assistant Edge Function (service role). Clients can read their own.
create table public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  created_at timestamptz not null default now()
);
create index assistant_messages_student on public.assistant_messages (student_id, created_at desc);

-- ─── Helpers ───────────────────────────────────────────────────────────────────────────────
-- True when the signed-in user is the active tutor of the learner.
create or replace function public.is_tutor_of(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tutor_links
    where student_id = p_student and tutor_id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.owns_session(p_session uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.sessions where id = p_session and student_id = auth.uid());
$$;

create or replace function public.tutors_session(p_session uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sessions s
    where s.id = p_session and public.is_tutor_of(s.student_id)
  );
$$;

-- New auth user → profile row (name from sign-up metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'tutor' then 'tutor' else 'student' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A tutor accepts an invite code. Enforces the regime's limit of 5 learners per 10 years (§1.1).
create or replace function public.accept_tutor_invite(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link public.tutor_links;
  v_count int;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;

  select * into v_link from public.tutor_links where invite_code = upper(trim(p_code)) for update;
  if not found or v_link.status <> 'pending' then raise exception 'INVALID_INVITE'; end if;
  if v_link.student_id = auth.uid() then raise exception 'CANNOT_TUTOR_SELF'; end if;

  select count(distinct student_id) into v_count
  from public.tutor_links
  where tutor_id = auth.uid() and accepted_at > now() - interval '10 years';
  if v_count >= 5 then raise exception 'TUTOR_LIMIT_REACHED'; end if;

  update public.tutor_links
  set tutor_id = auth.uid(), status = 'active', accepted_at = now()
  where id = v_link.id;

  update public.profiles set role = 'tutor' where id = auth.uid() and role = 'student'
    and not exists (select 1 from public.students where id = auth.uid());

  return v_link.student_id;
end;
$$;

revoke all on function public.accept_tutor_invite(text) from public, anon;
grant execute on function public.accept_tutor_invite(text) to authenticated;

-- ─── Row Level Security ────────────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.exam_centers enable row level security;
alter table public.critical_points enable row level security;
alter table public.training_routes enable row level security;
alter table public.students enable row level security;
alter table public.tutor_links enable row level security;
alter table public.sessions enable row level security;
alter table public.session_errors enable row level security;
alter table public.mock_exams enable row level security;
alter table public.stage_progress enable row level security;
alter table public.assistant_messages enable row level security;

-- Profiles: yourself, plus the people you are linked with (name only matters to the UI).
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or public.is_tutor_of(id)
    or exists (
      select 1 from public.tutor_links l
      where l.student_id = auth.uid() and l.tutor_id = profiles.id and l.status = 'active'
    )
  );
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Curated data: readable by any signed-in user.
create policy exam_centers_read on public.exam_centers for select to authenticated using (active);
create policy critical_points_read on public.critical_points for select to authenticated using (true);
create policy training_routes_read on public.training_routes for select to authenticated using (true);

-- Learners: own row; their tutor can read it.
create policy students_select on public.students for select to authenticated
  using (id = auth.uid() or public.is_tutor_of(id));
create policy students_insert on public.students for insert to authenticated
  with check (id = auth.uid() and plan = 'free' and purchased_at is null);
-- The plan only changes through the payments webhook (service role).
create policy students_update on public.students for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and plan = (select s.plan from public.students s where s.id = auth.uid()));

-- Tutor links: the learner manages them; the tutor sees their own active ones.
create policy tutor_links_select on public.tutor_links for select to authenticated
  using (student_id = auth.uid() or tutor_id = auth.uid());
create policy tutor_links_insert on public.tutor_links for insert to authenticated
  with check (student_id = auth.uid() and tutor_id is null and status = 'pending');
create policy tutor_links_update on public.tutor_links for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid() and status in ('pending', 'revoked'));
create policy tutor_links_delete on public.tutor_links for delete to authenticated using (student_id = auth.uid());

-- Sessions: the learner owns them; the tutor can read.
create policy sessions_select on public.sessions for select to authenticated
  using (student_id = auth.uid() or public.is_tutor_of(student_id));
create policy sessions_insert on public.sessions for insert to authenticated with check (student_id = auth.uid());
create policy sessions_update on public.sessions for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy sessions_delete on public.sessions for delete to authenticated using (student_id = auth.uid());

create policy session_errors_select on public.session_errors for select to authenticated
  using (public.owns_session(session_id) or public.tutors_session(session_id));
create policy session_errors_insert on public.session_errors for insert to authenticated
  with check (public.owns_session(session_id) or public.tutors_session(session_id));
create policy session_errors_delete on public.session_errors for delete to authenticated
  using (public.owns_session(session_id) or public.tutors_session(session_id));

create policy mock_exams_select on public.mock_exams for select to authenticated
  using (student_id = auth.uid() or public.is_tutor_of(student_id));
create policy mock_exams_insert on public.mock_exams for insert to authenticated with check (student_id = auth.uid());

create policy stage_progress_select on public.stage_progress for select to authenticated
  using (student_id = auth.uid() or public.is_tutor_of(student_id));
create policy stage_progress_upsert on public.stage_progress for insert to authenticated with check (student_id = auth.uid());
create policy stage_progress_update on public.stage_progress for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());

create policy assistant_messages_select on public.assistant_messages for select to authenticated
  using (student_id = auth.uid());
