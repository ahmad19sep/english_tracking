-- The daily lesson: a 200-lesson course, a revision of the last lesson, and a weekly review lesson.
-- Additive only: one new table and one widened check constraint. No data is changed or removed.

-- Tasks can now belong to the "lesson" track.
alter table public.tasks drop constraint if exists tasks_track_check;
alter table public.tasks add constraint tasks_track_check check (
  track in ('writing', 'speaking', 'vocabulary', 'listening', 'reading', 'grammar', 'mistakes', 'client', 'accent', 'review', 'lesson')
);

-- One row per finished lesson, revision or weekly review.
create table if not exists public.lesson_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete set null,
  local_date date not null,
  lesson_id text not null,
  kind text not null check (kind in ('lesson', 'revision', 'review')),
  correct int not null default 0 check (correct between 0 and 100),
  total int not null default 0 check (total between 0 and 100),
  recall_known int check (recall_known between 0 and 100),
  recall_total int check (recall_total between 0 and 100),
  produced text check (char_length(produced) <= 4000),
  minutes int not null default 0 check (minutes between 0 and 600),
  answers jsonb not null default '[]'::jsonb,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  check (correct <= total)
);
create index if not exists lesson_logs_user_kind_idx on public.lesson_logs (user_id, kind, lesson_id);
create index if not exists lesson_logs_user_date_idx on public.lesson_logs (user_id, local_date);

alter table public.lesson_logs enable row level security;
drop policy if exists "own rows: select" on public.lesson_logs;
drop policy if exists "own rows: insert" on public.lesson_logs;
drop policy if exists "own rows: update" on public.lesson_logs;
drop policy if exists "own rows: delete" on public.lesson_logs;
create policy "own rows: select" on public.lesson_logs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: insert" on public.lesson_logs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows: update" on public.lesson_logs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows: delete" on public.lesson_logs for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.lesson_logs to authenticated;
revoke all on public.lesson_logs from anon;
