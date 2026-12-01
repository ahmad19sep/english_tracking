-- In-app reading and listening: store the comprehension-quiz result with the session log.
alter table public.input_logs add column if not exists quiz_correct int check (quiz_correct between 0 and 20);
alter table public.input_logs add column if not exists quiz_total int check (quiz_total between 0 and 20);
alter table public.input_logs add column if not exists dictation_correct int check (dictation_correct between 0 and 10);
create index if not exists input_logs_user_source_idx on public.input_logs (user_id, source_id) where source_id is not null;
