-- Ascend schema v1
-- Every table: user_id -> auth.users, created_at, RLS with owner-only policies.
-- Learning content lives in the repo (/content). Only the learner's own data lives here.

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null default '',
  timezone text not null default 'UTC',
  start_date date,
  current_level text not null default 'B2' check (current_level in ('B1', 'B2', 'B2+', 'C1', 'C1+', 'C2')),
  ielts_module text not null default 'academic' check (ielts_module in ('academic', 'general')),
  ielts_target numeric(2, 1) not null default 8.5 check (ielts_target between 5 and 9),
  exam_date date,
  daily_minutes int not null default 90 check (daily_minutes between 30 and 150),
  rest_weekday int not null default 0 check (rest_weekday between 0 and 6), -- 0 = Sunday
  accent_enabled boolean not null default false,
  ai_provider text not null default 'chatgpt' check (ai_provider in ('chatgpt', 'claude')),
  new_items_per_day int not null default 10 check (new_items_per_day between 5 and 20),
  journey_hours_target int not null default 600 check (journey_hours_target between 50 and 3000),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  on_the_go boolean not null default false,
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile row on sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- stages (a log: the latest row per track is the current stage)
-- ---------------------------------------------------------------------------
create table public.track_stages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track text not null check (track in ('writing', 'speaking')),
  stage int not null check (stage between 1 and 4),
  since_date date not null,
  reason text not null default 'start' check (reason in ('start', 'move_up', 'manual')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index track_stages_user_idx on public.track_stages (user_id, track, since_date desc, created_at desc);

-- ---------------------------------------------------------------------------
-- plans and tasks
-- ---------------------------------------------------------------------------
create table public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  local_date date not null,
  day_number int not null check (day_number >= 1),
  planned_minutes int not null default 0,
  is_rest_day boolean not null default false,
  meta jsonb not null default '{}'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, local_date)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id uuid not null references public.daily_plans (id) on delete cascade,
  local_date date not null,
  track text not null check (track in ('writing', 'speaking', 'vocabulary', 'listening', 'reading', 'grammar', 'mistakes', 'client', 'accent', 'review')),
  task_type text not null,
  content_id text,
  title text not null,
  context text not null check (context in ('anywhere', 'focus')),
  est_minutes int not null default 0,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  minutes_spent int not null default 0 check (minutes_spent between 0 and 600),
  completed_at timestamptz,
  sort_order int not null default 0,
  is_bonus boolean not null default false,
  score numeric(3, 1), -- first-check overall score, copied here for the Today card
  meta jsonb not null default '{}'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index tasks_user_date_idx on public.tasks (user_id, local_date);
create index tasks_plan_idx on public.tasks (plan_id, sort_order);
create index tasks_user_content_idx on public.tasks (user_id, content_id) where content_id is not null;

-- ---------------------------------------------------------------------------
-- submissions and checks
-- ---------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  local_date date not null,
  kind text not null check (kind in ('writing', 'speaking', 'roleplay', 'summary', 'sentences', 'real_work', 'reflection', 'accent')),
  text text not null default '',
  word_count int not null default 0,
  duration_seconds int,
  wpm numeric(5, 1),
  self_checks jsonb not null default '{}'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index submissions_user_date_idx on public.submissions (user_id, local_date);
create index submissions_task_idx on public.submissions (task_id, created_at desc);
create trigger submissions_updated_at before update on public.submissions
  for each row execute function public.set_updated_at();

create table public.checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  submission_id uuid not null references public.submissions (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  track text not null check (track in ('writing', 'speaking', 'client', 'other')),
  local_date date not null,
  is_first boolean not null default false,
  provider text not null default 'other' check (provider in ('chatgpt', 'claude', 'other', 'self')),
  overall numeric(3, 1) not null check (overall between 0 and 10),
  criteria jsonb not null default '{}'::jsonb,
  ielts_band numeric(2, 1),
  cefr text,
  focus_next text,
  raw_reply text,
  notes text,
  stage int,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index checks_user_date_idx on public.checks (user_id, local_date);
create index checks_user_track_idx on public.checks (user_id, track, created_at);
-- Only one first check per task: resubmissions never replace it.
create unique index checks_one_first_per_task on public.checks (task_id) where is_first;

-- ---------------------------------------------------------------------------
-- mistake bank
-- ---------------------------------------------------------------------------
create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null, -- normalized category + wrong text, used to merge duplicates
  check_id uuid references public.checks (id) on delete set null,
  category text not null,
  wrong text not null,
  "right" text not null,
  why text not null default '',
  occurrences int not null default 1,
  first_seen date not null,
  last_seen date not null,
  state text not null default 'active' check (state in ('active', 'fixed')),
  correct_streak int not null default 0,
  last_reviewed date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, key)
);
create index mistakes_user_seen_idx on public.mistakes (user_id, last_seen desc);

create table public.mistake_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mistake_id uuid not null references public.mistakes (id) on delete cascade,
  check_id uuid references public.checks (id) on delete cascade,
  local_date date not null,
  category text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index mistake_events_user_date_idx on public.mistake_events (user_id, local_date);

-- ---------------------------------------------------------------------------
-- vocabulary
-- ---------------------------------------------------------------------------
create table public.vocab_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null check (source in ('seed', 'custom', 'upgrade', 'noticed')),
  content_id text, -- seed item id
  phrase text not null,
  meaning text not null default '',
  example text not null default '',
  collocations text[] not null default '{}',
  tags text[] not null default '{}',
  used_count int not null default 0,
  last_used_date date,
  introduced_date date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index vocab_cards_user_content_uq on public.vocab_cards (user_id, content_id) where content_id is not null;
create index vocab_cards_user_idx on public.vocab_cards (user_id, created_at);

create table public.vocab_state (
  card_id uuid primary key references public.vocab_cards (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  state text not null default 'new' check (state in ('new', 'learning', 'review', 'mature')),
  ease numeric(4, 2) not null default 2.5,
  interval_days int not null default 0,
  due_date date,
  reps int not null default 0,
  lapses int not null default 0,
  last_reviewed date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index vocab_state_user_due_idx on public.vocab_state (user_id, due_date);

create table public.review_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('vocab', 'mistake')),
  card_id uuid references public.vocab_cards (id) on delete cascade,
  mistake_id uuid references public.mistakes (id) on delete cascade,
  rating text not null check (rating in ('again', 'hard', 'good', 'easy', 'correct', 'wrong')),
  correct boolean not null,
  reviewed_at timestamptz not null default now(),
  local_date date not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index review_log_user_date_idx on public.review_log (user_id, local_date);

-- ---------------------------------------------------------------------------
-- input, grammar, IELTS, weekly reviews
-- ---------------------------------------------------------------------------
create table public.input_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  local_date date not null,
  kind text not null check (kind in ('listening', 'reading')),
  title text not null,
  url text,
  source_id text,
  minutes int not null check (minutes between 0 and 600),
  summary text,
  noticed text[] not null default '{}',
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index input_logs_user_date_idx on public.input_logs (user_id, local_date);

create table public.grammar_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  unit_id text not null,
  local_date date not null,
  correct int not null,
  total int not null,
  answers jsonb not null default '[]'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index grammar_attempts_user_date_idx on public.grammar_attempts (user_id, local_date);

create table public.ielts_tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  local_date date not null,
  module text not null check (module in ('academic', 'general')),
  listening_raw int check (listening_raw between 0 and 40),
  reading_raw int check (reading_raw between 0 and 40),
  listening_band numeric(2, 1),
  reading_band numeric(2, 1),
  writing_band numeric(2, 1),
  speaking_band numeric(2, 1),
  overall numeric(2, 1),
  notes text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index ielts_tests_user_date_idx on public.ielts_tests (user_id, local_date);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  stats jsonb not null default '{}'::jsonb,
  reflection text not null default '',
  focus_next jsonb not null default '{}'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

-- ---------------------------------------------------------------------------
-- Row Level Security: owner-only on every table
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'track_stages', 'daily_plans', 'tasks', 'submissions', 'checks',
    'mistakes', 'mistake_events', 'vocab_cards', 'vocab_state', 'review_log',
    'input_logs', 'grammar_attempts', 'ielts_tests', 'weekly_reviews'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows: select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Views for the Progress screen (security_invoker: RLS of the caller applies)
-- ---------------------------------------------------------------------------
create view public.v_minutes_by_day_track
with (security_invoker = true) as
select user_id, local_date, track, sum(minutes_spent)::int as minutes
from public.tasks
where minutes_spent > 0
group by user_id, local_date, track;

create view public.v_day_summary
with (security_invoker = true) as
select
  p.user_id,
  p.local_date,
  p.day_number,
  p.is_rest_day,
  p.planned_minutes,
  count(t.id) filter (where not t.is_bonus) as planned_tasks,
  count(t.id) filter (where t.status = 'done') as done_tasks,
  count(t.id) filter (where t.status = 'done' and not t.is_bonus) as done_planned_tasks,
  coalesce(sum(t.minutes_spent), 0)::int as minutes_done
from public.daily_plans p
left join public.tasks t on t.plan_id = p.id
group by p.user_id, p.local_date, p.day_number, p.is_rest_day, p.planned_minutes;

create view public.v_rolling_scores
with (security_invoker = true) as
select
  c.user_id,
  c.track,
  c.id as check_id,
  c.task_id,
  c.local_date,
  c.created_at,
  c.overall,
  c.stage,
  round(avg(c.overall) over (
    partition by c.user_id, c.track
    order by c.created_at
    rows between 9 preceding and current row
  ), 2) as rolling
from public.checks c
where c.is_first;

create view public.v_mistake_counts_monthly
with (security_invoker = true) as
select user_id, date_trunc('month', local_date)::date as month, category, count(*)::int as count
from public.mistake_events
group by user_id, date_trunc('month', local_date), category;

grant select on public.v_minutes_by_day_track, public.v_day_summary, public.v_rolling_scores,
  public.v_mistake_counts_monthly to authenticated;
revoke all on public.v_minutes_by_day_track, public.v_day_summary, public.v_rolling_scores,
  public.v_mistake_counts_monthly from anon;

-- ---------------------------------------------------------------------------
-- record_check: save one check atomically.
-- Computes is_first, marks the task done, merges mistakes into the bank.
-- security invoker: the caller's RLS applies to every statement.
-- ---------------------------------------------------------------------------
create or replace function public.record_check(
  p_submission_id uuid,
  p_provider text,
  p_overall numeric,
  p_criteria jsonb,
  p_ielts_band numeric,
  p_cefr text,
  p_focus_next text,
  p_raw_reply text,
  p_notes text,
  p_mistakes jsonb, -- [{category, wrong, right, why}]
  p_minutes_spent int default null
)
returns table (check_id uuid, is_first boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_sub public.submissions%rowtype;
  v_task public.tasks%rowtype;
  v_first boolean;
  v_check uuid;
  v_track text;
  v_stage int;
  m jsonb;
  v_key text;
  v_mistake uuid;
begin
  select * into v_sub from public.submissions where id = p_submission_id;
  if not found then
    raise exception 'submission not found';
  end if;
  select * into v_task from public.tasks where id = v_sub.task_id;

  v_track := case
    when v_task.track in ('writing', 'speaking', 'client') then v_task.track
    else 'other'
  end;
  select ts.stage into v_stage
  from public.track_stages ts
  where ts.user_id = v_sub.user_id and ts.track = (case when v_track = 'speaking' then 'speaking' else 'writing' end)
  order by ts.since_date desc, ts.created_at desc
  limit 1;

  v_first := not exists (select 1 from public.checks c where c.task_id = v_task.id and c.is_first);

  insert into public.checks (
    user_id, submission_id, task_id, track, local_date, is_first, provider, overall,
    criteria, ielts_band, cefr, focus_next, raw_reply, notes, stage
  ) values (
    v_sub.user_id, v_sub.id, v_task.id, v_track, v_sub.local_date, v_first, p_provider,
    least(10, greatest(0, round(p_overall * 2) / 2)),
    coalesce(p_criteria, '{}'::jsonb), p_ielts_band, nullif(p_cefr, ''), nullif(p_focus_next, ''),
    p_raw_reply, nullif(p_notes, ''), v_stage
  ) returning id into v_check;

  update public.tasks t set
    status = 'done',
    completed_at = coalesce(t.completed_at, now()),
    score = case when v_first then least(10, greatest(0, round(p_overall * 2) / 2)) else t.score end,
    minutes_spent = greatest(t.minutes_spent, coalesce(p_minutes_spent, t.est_minutes))
  where t.id = v_task.id;

  for m in select * from jsonb_array_elements(coalesce(p_mistakes, '[]'::jsonb))
  loop
    continue when coalesce(trim(m ->> 'wrong'), '') = '' or coalesce(trim(m ->> 'right'), '') = '';
    v_key := (m ->> 'category') || '|' || lower(regexp_replace(trim(m ->> 'wrong'), '\s+', ' ', 'g'));
    insert into public.mistakes as mk (
      user_id, key, check_id, category, wrong, "right", why, occurrences, first_seen, last_seen
    ) values (
      v_sub.user_id, v_key, v_check, m ->> 'category', trim(m ->> 'wrong'), trim(m ->> 'right'),
      coalesce(m ->> 'why', ''), 1, v_sub.local_date, v_sub.local_date
    )
    on conflict (user_id, key) do update set
      occurrences = mk.occurrences + 1,
      last_seen = greatest(mk.last_seen, excluded.last_seen),
      "right" = excluded."right",
      why = case when excluded.why <> '' then excluded.why else mk.why end,
      -- A mistake that comes back is no longer fixed.
      state = 'active',
      correct_streak = 0
    returning mk.id into v_mistake;

    insert into public.mistake_events (user_id, mistake_id, check_id, local_date, category)
    values (v_sub.user_id, v_mistake, v_check, v_sub.local_date, m ->> 'category');
  end loop;

  return query select v_check, v_first;
end;
$$;
grant execute on function public.record_check to authenticated;
revoke execute on function public.record_check from anon, public;

-- ---------------------------------------------------------------------------
-- delete_my_account: the learner can delete everything, including the login.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
grant execute on function public.delete_my_account to authenticated;
revoke execute on function public.delete_my_account from anon, public;
