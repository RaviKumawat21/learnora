-- LearnFlow RLS isolation verification script.
-- Run inside the Supabase SQL Editor (runs in a transaction and rolls back cleanly).

begin;

-- Create two isolated synthetic auth users for testing
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, aud, role)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'user_a_test@learnflow.local',
    crypt('TestPassword123!', gen_salt('bf')),
    now(),
    '{"full_name": "User A"}'::jsonb,
    'authenticated',
    'authenticated'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'user_b_test@learnflow.local',
    crypt('TestPassword123!', gen_salt('bf')),
    now(),
    '{"full_name": "User B"}'::jsonb,
    'authenticated',
    'authenticated'
  );

-- Switch role to authenticated as User A and create records
set local role authenticated;
set local "request.jwt.claims" to '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';

insert into public.study_sessions (id, user_id, session_date, start_time, end_time, subject, topic, planned_minutes)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', auth.uid(), current_date, '09:00', '10:00', 'System Design', 'Indexing', 60);

insert into public.learning_notes (id, user_id, session_id, title, content, key_takeaway)
values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', auth.uid(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'B-Tree Indexes', 'Notes content', 'Match query order');

-- Switch to User B and assert User A's rows are invisible and cannot be modified
set local "request.jwt.claims" to '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';

do $$
declare
  v_session_count integer;
  v_note_count integer;
  v_profile_count integer;
  v_updated integer;
begin
  select count(*) into v_session_count from public.study_sessions where user_id = '11111111-1111-4111-8111-111111111111';
  select count(*) into v_note_count from public.learning_notes where user_id = '11111111-1111-4111-8111-111111111111';
  select count(*) into v_profile_count from public.profiles where id = '11111111-1111-4111-8111-111111111111';

  if v_session_count <> 0 or v_note_count <> 0 or v_profile_count <> 0 then
    raise exception 'RLS SELECT isolation failed: sessions=%, notes=%, profiles=%', v_session_count, v_note_count, v_profile_count;
  end if;

  update public.study_sessions set subject = 'Tampered' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  get diagnostics v_updated = row_count;
  if v_updated <> 0 then
    raise exception 'RLS UPDATE isolation failed: updated % rows', v_updated;
  end if;

  -- Confirm User B cannot attach a learning note to User A's study session
  begin
    insert into public.learning_notes (user_id, session_id, title)
    values (auth.uid(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Cross-user FK link');
    raise exception 'RLS cross-user FK check failed: insert succeeded unexpectedly';
  exception
    when insufficient_privilege then
      null; -- Expected RLS rejection
  end;
end;
$$;

rollback;
