-- Add per-session learning target and learning resources fields
alter table public.study_sessions
  add column if not exists learning_target text not null default '',
  add column if not exists learning_resources text not null default '';
