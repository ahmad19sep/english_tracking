-- IELTS band per criterion, from Task 1 / Task 2 checks.
alter table public.checks add column ielts_bands jsonb not null default '{}'::jsonb;

-- record_check v2: also stores per-criterion IELTS bands.
create or replace function public.record_check_v2(
  p_submission_id uuid,
  p_provider text,
  p_overall numeric,
  p_criteria jsonb,
  p_ielts_bands jsonb,
  p_ielts_band numeric,
  p_cefr text,
  p_focus_next text,
  p_raw_reply text,
  p_notes text,
  p_mistakes jsonb,
  p_minutes_spent int default null
)
returns table (check_id uuid, is_first boolean)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r record;
begin
  select * into r from public.record_check(
    p_submission_id, p_provider, p_overall, p_criteria, p_ielts_band, p_cefr, p_focus_next,
    p_raw_reply, p_notes, p_mistakes, p_minutes_spent
  );
  update public.checks set ielts_bands = coalesce(p_ielts_bands, '{}'::jsonb) where id = r.check_id;
  return query select r.check_id, r.is_first;
end;
$$;
grant execute on function public.record_check_v2 to authenticated;
revoke execute on function public.record_check_v2 from anon, public;
