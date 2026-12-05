
create unique index seminar_email_purpose_once_idx on public.seminar_email_attempts(registration_id,purpose) where purpose<>'response' and delivery_status in ('sending','sent','unknown');
alter table public.innovation_members add column adult_attestation boolean not null default false;
grant insert(adult_attestation), update(adult_attestation) on public.innovation_members to authenticated;
drop policy innovation_members_join on public.innovation_members;
create policy innovation_members_join on public.innovation_members for insert to authenticated with check((select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and adult_attestation and status='pending');
drop policy innovation_members_edit on public.innovation_members;
create policy innovation_members_edit on public.innovation_members for update to authenticated using((select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false') with check((select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and (status='withdrawn' or (status='pending' and adult_attestation)));
drop policy innovation_members_directory on public.innovation_members;
create policy innovation_members_directory on public.innovation_members for select to authenticated using((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and status='approved' and directory_consent and adult_attestation);
create table public.seminar_feedback(
 user_id uuid primary key references auth.users(id) on delete cascade,
 rating smallint not null check(rating between 1 and 5),
 useful_topic text not null check(char_length(useful_topic) between 2 and 100),
 feedback text not null default '' check(char_length(feedback)<=1500),
 created_at timestamptz not null default now()
);
alter table public.seminar_feedback enable row level security;
revoke all on public.seminar_feedback from public,anon,authenticated;
grant select on public.seminar_feedback to authenticated;
grant insert(user_id,rating,useful_topic,feedback) on public.seminar_feedback to authenticated;
grant all on public.seminar_feedback to service_role;
create policy seminar_feedback_submit on public.seminar_feedback for insert to authenticated with check((select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and now()>='2026-12-10 19:45:00+02'::timestamptz);
create policy seminar_feedback_read on public.seminar_feedback for select to authenticated using((select auth.uid())=user_id or (public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
