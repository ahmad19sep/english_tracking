-- Explicit privileges for signed-in users.
-- Some Supabase projects do not automatically expose tables created in SQL to the Data API roles.
-- Row Level Security still limits every row to its owner; these grants only let the policies apply.

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.track_stages,
  public.daily_plans,
  public.tasks,
  public.submissions,
  public.checks,
  public.mistakes,
  public.mistake_events,
  public.vocab_cards,
  public.vocab_state,
  public.review_log,
  public.input_logs,
  public.grammar_attempts,
  public.ielts_tests,
  public.weekly_reviews
to authenticated;

grant select on
  public.v_minutes_by_day_track,
  public.v_day_summary,
  public.v_rolling_scores,
  public.v_mistake_counts_monthly
to authenticated;

grant execute on function public.record_check(uuid, text, numeric, jsonb, numeric, text, text, text, text, jsonb, int) to authenticated;
grant execute on function public.record_check_v2(uuid, text, numeric, jsonb, jsonb, numeric, text, text, text, text, jsonb, int) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- Anonymous visitors get nothing.
revoke all on all tables in schema public from anon;

-- Make sure every existing user has a profile row (covers sign-ups made before the grants existed).
insert into public.profiles (user_id, display_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'display_name', '')
from auth.users u
on conflict (user_id) do nothing;
