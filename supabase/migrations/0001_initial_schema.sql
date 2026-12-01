-- LearnFlow initial PostgreSQL schema, indexes, triggers, and Row Level Security (RLS)
-- Compatible with Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Shared updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Profiles table (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Schedule slots table (configurable daily timetable)
-- ---------------------------------------------------------------------------
create table if not exists public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_time time not null,
  end_time time not null,
  activity text not null check (char_length(trim(activity)) > 0),
  activity_type text not null check (activity_type in ('study', 'wellness', 'break', 'other')),
  is_active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schedule_slots_time_order check (end_time > start_time)
);

create index if not exists idx_schedule_slots_user_sort
  on public.schedule_slots (user_id, sort_order);

create trigger trg_schedule_slots_updated_at
  before update on public.schedule_slots
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Study sessions table
-- ---------------------------------------------------------------------------
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  subject text not null default '',
  topic text not null default '',
  planned_minutes integer not null check (planned_minutes >= 0),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  focus_score integer check (focus_score is null or (focus_score >= 1 and focus_score <= 5)),
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'done', 'partial', 'skipped')),
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint study_sessions_time_order check (end_time > start_time)
);

create index if not exists idx_study_sessions_user_date
  on public.study_sessions (user_id, session_date);

create index if not exists idx_study_sessions_user_status_date
  on public.study_sessions (user_id, status, session_date);

create trigger trg_study_sessions_updated_at
  before update on public.study_sessions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Learning notes table
-- ---------------------------------------------------------------------------
create table if not exists public.learning_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.study_sessions(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  content text not null default '',
  key_takeaway text not null default '',
  example text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_learning_notes_user_created
  on public.learning_notes (user_id, created_at desc);

create trigger trg_learning_notes_updated_at
  before update on public.learning_notes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Doubts table
-- ---------------------------------------------------------------------------
create table if not exists public.doubts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.study_sessions(id) on delete set null,
  learning_note_id uuid references public.learning_notes(id) on delete set null,
  question text not null check (char_length(trim(question)) > 0),
  explanation text not null default '',
  solution text not null default '',
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_doubts_user_status_created
  on public.doubts (user_id, status, created_at desc);

create trigger trg_doubts_updated_at
  before update on public.doubts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Revision tasks table
-- ---------------------------------------------------------------------------
create table if not exists public.revision_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  learning_note_id uuid references public.learning_notes(id) on delete set null,
  topic text not null check (char_length(trim(topic)) > 0),
  due_date date not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_revision_tasks_user_status_due
  on public.revision_tasks (user_id, status, due_date);

create trigger trg_revision_tasks_updated_at
  before update on public.revision_tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.schedule_slots enable row level security;
alter table public.study_sessions enable row level security;
alter table public.learning_notes enable row level security;
alter table public.doubts enable row level security;
alter table public.revision_tasks enable row level security;

-- profiles policies
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = id);

-- schedule_slots policies
create policy "schedule_slots_select_own"
  on public.schedule_slots for select
  to authenticated
  using (auth.uid() = user_id);

create policy "schedule_slots_insert_own"
  on public.schedule_slots for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "schedule_slots_update_own"
  on public.schedule_slots for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "schedule_slots_delete_own"
  on public.schedule_slots for delete
  to authenticated
  using (auth.uid() = user_id);

-- study_sessions policies
create policy "study_sessions_select_own"
  on public.study_sessions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "study_sessions_insert_own"
  on public.study_sessions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "study_sessions_update_own"
  on public.study_sessions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "study_sessions_delete_own"
  on public.study_sessions for delete
  to authenticated
  using (auth.uid() = user_id);

-- learning_notes policies (also verifies optional session_id belongs to caller)
create policy "learning_notes_select_own"
  on public.learning_notes for select
  to authenticated
  using (auth.uid() = user_id);

create policy "learning_notes_insert_own"
  on public.learning_notes for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.study_sessions s
        where s.id = session_id and s.user_id = auth.uid()
      )
    )
  );

create policy "learning_notes_update_own"
  on public.learning_notes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.study_sessions s
        where s.id = session_id and s.user_id = auth.uid()
      )
    )
  );

create policy "learning_notes_delete_own"
  on public.learning_notes for delete
  to authenticated
  using (auth.uid() = user_id);

-- doubts policies (also verifies optional session_id and learning_note_id belong to caller)
create policy "doubts_select_own"
  on public.doubts for select
  to authenticated
  using (auth.uid() = user_id);

create policy "doubts_insert_own"
  on public.doubts for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.study_sessions s
        where s.id = session_id and s.user_id = auth.uid()
      )
    )
    and (
      learning_note_id is null
      or exists (
        select 1 from public.learning_notes n
        where n.id = learning_note_id and n.user_id = auth.uid()
      )
    )
  );

create policy "doubts_update_own"
  on public.doubts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.study_sessions s
        where s.id = session_id and s.user_id = auth.uid()
      )
    )
    and (
      learning_note_id is null
      or exists (
        select 1 from public.learning_notes n
        where n.id = learning_note_id and n.user_id = auth.uid()
      )
    )
  );

create policy "doubts_delete_own"
  on public.doubts for delete
  to authenticated
  using (auth.uid() = user_id);

-- revision_tasks policies (also verifies optional learning_note_id belongs to caller)
create policy "revision_tasks_select_own"
  on public.revision_tasks for select
  to authenticated
  using (auth.uid() = user_id);

create policy "revision_tasks_insert_own"
  on public.revision_tasks for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      learning_note_id is null
      or exists (
        select 1 from public.learning_notes n
        where n.id = learning_note_id and n.user_id = auth.uid()
      )
    )
  );

create policy "revision_tasks_update_own"
  on public.revision_tasks for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      learning_note_id is null
      or exists (
        select 1 from public.learning_notes n
        where n.id = learning_note_id and n.user_id = auth.uid()
      )
    )
  );

create policy "revision_tasks_delete_own"
  on public.revision_tasks for delete
  to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 9. New-user provisioning trigger (profile + initial configurable timetable)
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), '');

  insert into public.profiles (id, full_name, timezone)
  values (new.id, v_full_name, 'Asia/Kolkata')
  on conflict (id) do nothing;

  insert into public.schedule_slots (
    user_id, start_time, end_time, activity, activity_type, is_active, sort_order
  ) values
    (new.id, '07:00', '08:00', 'Study / mental exercise', 'study', true, 1),
    (new.id, '08:00', '09:00', 'Running + Pranayama', 'wellness', true, 2),
    (new.id, '09:00', '11:30', 'Study', 'study', true, 3),
    (new.id, '11:30', '12:30', 'Lunch + break', 'break', true, 4),
    (new.id, '12:30', '14:30', 'Study', 'study', true, 5),
    (new.id, '14:30', '15:00', 'Break', 'break', true, 6),
    (new.id, '15:00', '17:00', 'Study', 'study', true, 7),
    (new.id, '17:00', '17:15', 'Break', 'break', true, 8),
    (new.id, '17:15', '19:00', 'Study', 'study', true, 9),
    (new.id, '19:00', '20:00', 'Break', 'break', true, 10),
    (new.id, '20:00', '23:00', 'Study', 'study', true, 11);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
