-- Built on Discipline: initial account and training data foundation.
-- Apply through Supabase SQL Editor or the Supabase CLI.
-- Roles are provisioned by an administrator; users cannot promote themselves.

create extension if not exists pgcrypto;

create type public.app_role as enum ('owner', 'coach', 'trainee');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role public.app_role not null default 'trainee',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'trainee'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.is_assigned_coach(target_trainee uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.coach_trainee_assignments
    where coach_id = (select auth.uid())
      and trainee_id = target_trainee
      and active = true
  )
$$;

create table public.coach_trainee_assignments (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (coach_id, trainee_id),
  check (coach_id <> trainee_id)
);

create table public.training_programs (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text not null default '',
  start_date date,
  end_date date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger training_programs_updated_at
  before update on public.training_programs
  for each row execute procedure public.set_updated_at();

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  program_id uuid references public.training_programs(id) on delete set null,
  session_date timestamptz not null default now(),
  title text not null,
  status text not null default 'completed' check (status in ('planned', 'in_progress', 'completed', 'skipped')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_name text not null,
  set_number integer not null check (set_number > 0),
  reps integer check (reps is null or reps >= 0),
  load numeric(8,2) check (load is null or load >= 0),
  load_per_hand boolean not null default false,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (session_id, exercise_name, set_number)
);

create table public.conditioning_entries (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  activity_date timestamptz not null default now(),
  activity_type text not null,
  distance_miles numeric(7,2) check (distance_miles is null or distance_miles >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  effort_zone text,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.body_comp_scans (
  id uuid primary key default gen_random_uuid(),
  trainee_id uuid not null references public.profiles(id) on delete cascade,
  scanned_at timestamptz not null default now(),
  source text not null default 'SECA',
  weight_lb numeric(7,2) check (weight_lb is null or weight_lb >= 0),
  body_fat_percent numeric(5,2) check (body_fat_percent between 0 and 100),
  fat_mass_lb numeric(7,2) check (fat_mass_lb is null or fat_mass_lb >= 0),
  lean_mass_lb numeric(7,2) check (lean_mass_lb is null or lean_mass_lb >= 0),
  muscle_mass_lb numeric(7,2) check (muscle_mass_lb is null or muscle_mass_lb >= 0),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index assignments_coach_idx on public.coach_trainee_assignments(coach_id, active);
create index assignments_trainee_idx on public.coach_trainee_assignments(trainee_id, active);
create index programs_trainee_idx on public.training_programs(trainee_id, active);
create index sessions_trainee_date_idx on public.workout_sessions(trainee_id, session_date desc);
create index conditioning_trainee_date_idx on public.conditioning_entries(trainee_id, activity_date desc);
create index body_comp_trainee_date_idx on public.body_comp_scans(trainee_id, scanned_at desc);

alter table public.profiles enable row level security;
alter table public.coach_trainee_assignments enable row level security;
alter table public.training_programs enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_sets enable row level security;
alter table public.conditioning_entries enable row level security;
alter table public.body_comp_scans enable row level security;

-- Profiles are readable by the account owner, their assigned coach, or platform owner.
-- No client-side profile update policy is provided: role changes remain administrative.
create policy "profiles_read_self_or_owner_or_assigned_coach"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or public.current_app_role() = 'owner'
  or (public.current_app_role() = 'coach' and public.is_assigned_coach(id))
);

create policy "assignments_read_involved_or_owner"
on public.coach_trainee_assignments for select to authenticated
using (
  coach_id = (select auth.uid())
  or trainee_id = (select auth.uid())
  or public.current_app_role() = 'owner'
);

create policy "programs_read_trainee_coach_owner"
on public.training_programs for select to authenticated
using (
  trainee_id = (select auth.uid())
  or (coach_id = (select auth.uid()) and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

create policy "programs_coach_owner_insert"
on public.training_programs for insert to authenticated
with check (
  (public.current_app_role() = 'coach' and coach_id = (select auth.uid()) and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

create policy "programs_coach_owner_update"
on public.training_programs for update to authenticated
using (
  (coach_id = (select auth.uid()) and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
)
with check (
  (coach_id = (select auth.uid()) and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

create policy "sessions_read_self_coach_owner"
on public.workout_sessions for select to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
);

create policy "sessions_insert_self"
on public.workout_sessions for insert to authenticated
with check (
  trainee_id = (select auth.uid())
  or (public.current_app_role() = 'coach' and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

create policy "sessions_update_self_coach_owner"
on public.workout_sessions for update to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
)
with check (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
);

create policy "sets_access_via_session"
on public.workout_sets for all to authenticated
using (
  exists (
    select 1 from public.workout_sessions s
    where s.id = session_id
      and (
        s.trainee_id = (select auth.uid())
        or public.is_assigned_coach(s.trainee_id)
        or public.current_app_role() = 'owner'
      )
  )
)
with check (
  exists (
    select 1 from public.workout_sessions s
    where s.id = session_id
      and (
        s.trainee_id = (select auth.uid())
        or public.is_assigned_coach(s.trainee_id)
        or public.current_app_role() = 'owner'
      )
  )
);

create policy "conditioning_read_self_coach_owner"
on public.conditioning_entries for select to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
);

create policy "conditioning_write_self_coach_owner"
on public.conditioning_entries for all to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
)
with check (
  trainee_id = (select auth.uid())
  or (public.current_app_role() = 'coach' and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

create policy "body_comp_read_self_coach_owner"
on public.body_comp_scans for select to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
);

create policy "body_comp_write_self_coach_owner"
on public.body_comp_scans for all to authenticated
using (
  trainee_id = (select auth.uid())
  or public.is_assigned_coach(trainee_id)
  or public.current_app_role() = 'owner'
)
with check (
  trainee_id = (select auth.uid())
  or (public.current_app_role() = 'coach' and public.is_assigned_coach(trainee_id))
  or public.current_app_role() = 'owner'
);

-- IMPORTANT: Assign the first owner only after their account has been created.
-- Run manually in the Supabase SQL editor, replacing the email:
-- update public.profiles set role = 'owner' where email = 'your-login-email@example.com';
