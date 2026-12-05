-- Phases 5–7: isolated learning, launchpad, mentoring and Demo Day.
create table public.innovation_learning(id uuid primary key default gen_random_uuid(),title text not null check(char_length(trim(title)) between 3 and 120),track text not null default '' check(char_length(track)<=80),kind text not null default 'lesson' check(kind in ('lesson','workshop','recording','resource')),summary text not null default '' check(char_length(summary)<=600),content text not null default '' check(char_length(content)<=8000),resource_url text not null default '' check(char_length(resource_url)<=1800),starts_at timestamptz,minutes integer not null default 20 check(minutes between 1 and 480),sort_order integer not null default 0,published boolean not null default false,created_at timestamptz not null default now());
alter table public.innovation_learning enable row level security;
revoke all on public.innovation_learning from public,anon,authenticated;
grant select on public.innovation_learning to authenticated,anon;
grant insert(title,track,kind,summary,content,resource_url,starts_at,minutes,sort_order,published) on public.innovation_learning to authenticated;
grant update(title,track,kind,summary,content,resource_url,starts_at,minutes,sort_order,published) on public.innovation_learning to authenticated;
grant all on public.innovation_learning to service_role;
create policy innovation_learning_published on public.innovation_learning for select to anon,authenticated using(published);
create policy innovation_learning_staff_read on public.innovation_learning for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_learning_staff_add on public.innovation_learning for insert to authenticated with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_learning_staff_edit on public.innovation_learning for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));

create table public.innovation_learning_progress(user_id uuid not null references auth.users(id) on delete cascade,learning_id uuid not null references public.innovation_learning(id) on delete cascade,reflection text not null default '' check(char_length(reflection)<=1200),completed_at timestamptz not null default now(),primary key(user_id,learning_id));
alter table public.innovation_learning_progress enable row level security;
revoke all on public.innovation_learning_progress from public,anon,authenticated;
grant select on public.innovation_learning_progress to authenticated;
grant insert(user_id,learning_id,reflection) on public.innovation_learning_progress to authenticated;
grant update(reflection) on public.innovation_learning_progress to authenticated;
grant all on public.innovation_learning_progress to service_role;
create policy innovation_learning_progress_own on public.innovation_learning_progress for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_learning_progress_complete on public.innovation_learning_progress for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and exists(select 1 from public.innovation_learning l where l.id=learning_id and l.published));
create policy innovation_learning_progress_edit on public.innovation_learning_progress for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()))) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_learning_progress_staff_read on public.innovation_learning_progress for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_learning_progress_lesson_idx on public.innovation_learning_progress(learning_id);
create table public.innovation_ventures(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,idea_id uuid references public.innovation_ideas(id) on delete set null,title text not null check(char_length(trim(title)) between 3 and 120),customer text not null default '' check(char_length(customer)<=1200),validation text not null default '' check(char_length(validation)<=2000),solution text not null default '' check(char_length(solution)<=2000),pricing text not null default '' check(char_length(pricing)<=1200),marketing text not null default '' check(char_length(marketing)<=1200),security text not null default '' check(char_length(security)<=1200),next_step text not null default '' check(char_length(next_step)<=1200),stage text not null default 'discovery' check(stage in ('discovery','validation','prototype','pilot','launch')),milestones text[] not null default '{}' check(milestones <@ array['customer','validation','prototype','security','pricing','pilot','launch']::text[] and cardinality(milestones)<=7),created_at timestamptz not null default now());
alter table public.innovation_ventures enable row level security;
revoke all on public.innovation_ventures from public,anon,authenticated;
grant select on public.innovation_ventures to authenticated;
grant insert(user_id,idea_id,title,customer,validation,solution,pricing,marketing,security,next_step,stage,milestones) on public.innovation_ventures to authenticated;
grant update(title,customer,validation,solution,pricing,marketing,security,next_step,stage,milestones) on public.innovation_ventures to authenticated;
grant all on public.innovation_ventures to service_role;
create policy innovation_ventures_own on public.innovation_ventures for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_ventures_add on public.innovation_ventures for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)) and (idea_id is null or exists(select 1 from public.innovation_ideas i where i.id=idea_id and i.owner_id=(select auth.uid()) and i.status in ('approved','pending'))));
create policy innovation_ventures_edit on public.innovation_ventures for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()))) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)));
create policy innovation_ventures_staff_read on public.innovation_ventures for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_ventures_owner_idx on public.innovation_ventures(user_id);
create unique index innovation_ventures_idea_once_idx on public.innovation_ventures(idea_id) where idea_id is not null;
create table public.innovation_mentor_profiles(user_id uuid not null references auth.users(id) on delete cascade primary key,display_name text not null check(char_length(trim(display_name)) between 2 and 80),expertise text not null default '' check(char_length(expertise)<=500),bio text not null default '' check(char_length(bio)<=1200),availability text not null default '' check(char_length(availability)<=300),directory_consent boolean not null default false,status text not null default 'pending' check(status in ('pending','approved','declined','withdrawn')),created_at timestamptz not null default now());
alter table public.innovation_mentor_profiles enable row level security;
revoke all on public.innovation_mentor_profiles from public,anon,authenticated;
grant select on public.innovation_mentor_profiles to authenticated;
grant insert(user_id,display_name,expertise,bio,availability,directory_consent) on public.innovation_mentor_profiles to authenticated;
grant update(display_name,expertise,bio,availability,directory_consent,status) on public.innovation_mentor_profiles to authenticated;
grant all on public.innovation_mentor_profiles to service_role;
create policy innovation_mentor_profiles_own on public.innovation_mentor_profiles for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_mentor_profiles_directory on public.innovation_mentor_profiles for select to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and status='approved' and directory_consent);
create policy innovation_mentor_profiles_apply on public.innovation_mentor_profiles for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)) and status='pending');
create policy innovation_mentor_profiles_edit on public.innovation_mentor_profiles for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()))) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (status='withdrawn' or (status='pending' and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)))));
create policy innovation_mentor_profiles_staff_read on public.innovation_mentor_profiles for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_mentor_profiles_staff_add on public.innovation_mentor_profiles for insert to authenticated with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_mentor_profiles_staff_edit on public.innovation_mentor_profiles for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));

create table public.innovation_mentorships(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,mentor_id uuid not null references public.innovation_mentor_profiles(user_id) on delete cascade,venture_id uuid references public.innovation_ventures(id) on delete set null,goal text not null check(char_length(trim(goal)) between 10 and 1500),mentor_note text not null default '' check(char_length(mentor_note)<=1500),staff_note text not null default '' check(char_length(staff_note)<=1500),status text not null default 'pending' check(status in ('pending','accepted','declined','withdrawn','completed')),created_at timestamptz not null default now(),unique(user_id,mentor_id),check(user_id<>mentor_id));
alter table public.innovation_mentorships enable row level security;
revoke all on public.innovation_mentorships from public,anon,authenticated;
grant select on public.innovation_mentorships to authenticated;
grant insert(user_id,mentor_id,venture_id,goal) on public.innovation_mentorships to authenticated;
grant update(status,mentor_note,staff_note) on public.innovation_mentorships to authenticated;
grant all on public.innovation_mentorships to service_role;
create policy innovation_mentorships_parties on public.innovation_mentorships for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) or (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and mentor_id=(select auth.uid())));
create policy innovation_mentorships_request on public.innovation_mentorships for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)) and status='pending' and exists(select 1 from public.innovation_mentor_profiles p where p.user_id=mentor_id and p.status='approved' and p.directory_consent) and (venture_id is null or exists(select 1 from public.innovation_ventures v where v.id=venture_id and v.user_id=(select auth.uid()))));
create policy innovation_mentorships_withdraw on public.innovation_mentorships for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status in ('pending','accepted')) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status='withdrawn');
create policy innovation_mentorships_mentor_decide on public.innovation_mentorships for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and mentor_id=(select auth.uid())) and status in ('pending','accepted')) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and mentor_id=(select auth.uid())) and status in ('accepted','declined','completed'));
create policy innovation_mentorships_staff_read on public.innovation_mentorships for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_mentorships_staff_edit on public.innovation_mentorships for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_mentorships_mentor_idx on public.innovation_mentorships(mentor_id);
create index innovation_mentorships_venture_idx on public.innovation_mentorships(venture_id);
create table public.innovation_demo_events(id uuid primary key default gen_random_uuid(),title text not null check(char_length(trim(title)) between 3 and 120),description text not null default '' check(char_length(description)<=3000),format text not null default 'Online (to be confirmed)' check(char_length(format)<=120),starts_at timestamptz,ends_at timestamptz,submission_deadline timestamptz,published boolean not null default false,applications_open boolean not null default false,created_at timestamptz not null default now(),check(ends_at is null or starts_at is not null and ends_at>starts_at),check(not applications_open or (published and starts_at is not null and ends_at is not null and submission_deadline is not null and submission_deadline<starts_at)));
alter table public.innovation_demo_events enable row level security;
revoke all on public.innovation_demo_events from public,anon,authenticated;
grant select on public.innovation_demo_events to authenticated,anon;
grant insert(title,description,format,starts_at,ends_at,submission_deadline,published,applications_open) on public.innovation_demo_events to authenticated;
grant update(title,description,format,starts_at,ends_at,submission_deadline,published,applications_open) on public.innovation_demo_events to authenticated;
grant all on public.innovation_demo_events to service_role;
create policy innovation_demo_events_published on public.innovation_demo_events for select to anon,authenticated using(published);
create policy innovation_demo_events_staff_read on public.innovation_demo_events for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_events_staff_add on public.innovation_demo_events for insert to authenticated with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_events_staff_edit on public.innovation_demo_events for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));

create table public.innovation_demo_pitches(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,event_id uuid not null references public.innovation_demo_events(id) on delete cascade,venture_id uuid not null references public.innovation_ventures(id) on delete cascade,title text not null check(char_length(trim(title)) between 3 and 120),summary text not null default '' check(char_length(summary)<=2000),demo_url text not null default '' check(char_length(demo_url)<=1800),ask text not null default '' check(char_length(ask)<=1000),showcase_consent boolean not null default false,status text not null default 'submitted' check(status in ('submitted','shortlisted','selected','declined','withdrawn','presented')),problem_score integer check(problem_score between 1 and 5),solution_score integer check(solution_score between 1 and 5),feasibility_score integer check(feasibility_score between 1 and 5),impact_score integer check(impact_score between 1 and 5),feedback text not null default '' check(char_length(feedback)<=2000),created_at timestamptz not null default now(),unique(event_id,venture_id));
alter table public.innovation_demo_pitches enable row level security;
revoke all on public.innovation_demo_pitches from public,anon,authenticated;
grant select on public.innovation_demo_pitches to authenticated;
grant insert(user_id,event_id,venture_id,title,summary,demo_url,ask,showcase_consent) on public.innovation_demo_pitches to authenticated;
grant update(status,showcase_consent,problem_score,solution_score,feasibility_score,impact_score,feedback) on public.innovation_demo_pitches to authenticated;
grant all on public.innovation_demo_pitches to service_role;
create policy innovation_demo_pitches_own on public.innovation_demo_pitches for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_demo_pitches_submit on public.innovation_demo_pitches for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.adult_attestation)) and status='submitted' and exists(select 1 from public.innovation_ventures v where v.id=venture_id and v.user_id=(select auth.uid())) and exists(select 1 from public.innovation_demo_events e where e.id=event_id and e.published and e.applications_open and now()<e.submission_deadline));
create policy innovation_demo_pitches_withdraw on public.innovation_demo_pitches for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status in ('submitted','shortlisted','selected','presented')) with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status='withdrawn' and not showcase_consent);
create policy innovation_demo_pitches_staff_read on public.innovation_demo_pitches for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_pitches_staff_review on public.innovation_demo_pitches for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_demo_pitches_user_idx on public.innovation_demo_pitches(user_id);
create index innovation_demo_pitches_venture_idx on public.innovation_demo_pitches(venture_id);
create table public.innovation_demo_rsvps(user_id uuid not null references auth.users(id) on delete cascade,event_id uuid not null references public.innovation_demo_events(id) on delete cascade,role text not null default 'attendee' check(role in ('attendee','mentor','business','institution','investor')),interest text not null default '' check(char_length(interest)<=1000),status text not null default 'registered' check(status in ('registered','withdrawn','attended','absent')),created_at timestamptz not null default now(),primary key(user_id,event_id));
alter table public.innovation_demo_rsvps enable row level security;
revoke all on public.innovation_demo_rsvps from public,anon,authenticated;
grant select on public.innovation_demo_rsvps to authenticated;
grant insert(user_id,event_id,role,interest) on public.innovation_demo_rsvps to authenticated;
grant update(status) on public.innovation_demo_rsvps to authenticated;
grant all on public.innovation_demo_rsvps to service_role;
create policy innovation_demo_rsvps_own on public.innovation_demo_rsvps for select to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())));
create policy innovation_demo_rsvps_register on public.innovation_demo_rsvps for insert to authenticated with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status='registered' and exists(select 1 from public.innovation_demo_events e where e.id=event_id and e.published and e.starts_at>now()));
create policy innovation_demo_rsvps_withdraw on public.innovation_demo_rsvps for update to authenticated using((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status='registered') with check((((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) and status='withdrawn');
create policy innovation_demo_rsvps_staff_read on public.innovation_demo_rsvps for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_rsvps_staff_attendance on public.innovation_demo_rsvps for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_demo_rsvps_event_idx on public.innovation_demo_rsvps(event_id);
create function public.innovation_guard_review_fields() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if current_user in ('postgres','service_role','supabase_admin') or public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive') then return new; end if;
 if tg_table_name='innovation_demo_pitches' then
  if new.problem_score is distinct from old.problem_score or new.solution_score is distinct from old.solution_score or new.feasibility_score is distinct from old.feasibility_score or new.impact_score is distinct from old.impact_score or new.feedback is distinct from old.feedback then raise exception 'Review fields are staff-only' using errcode='42501'; end if;
 elsif tg_table_name='innovation_mentorships' then
  if new.staff_note is distinct from old.staff_note or ((select auth.uid())<>old.mentor_id and new.mentor_note is distinct from old.mentor_note) then raise exception 'Restricted mentorship note' using errcode='42501'; end if;
 end if;
 return new;
end $$;
revoke all on function public.innovation_guard_review_fields() from public,anon,authenticated;
create trigger innovation_pitch_review_guard before update on public.innovation_demo_pitches for each row execute function public.innovation_guard_review_fields();
create trigger innovation_mentor_review_guard before update on public.innovation_mentorships for each row execute function public.innovation_guard_review_fields();
create table public.innovation_demo_showcase(pitch_id uuid primary key references public.innovation_demo_pitches(id) on delete cascade,event_id uuid not null references public.innovation_demo_events(id) on delete cascade,title text not null check(char_length(title)<=120),summary text not null check(char_length(summary)<=2000),ask text not null default '' check(char_length(ask)<=1000),published boolean not null default false,created_at timestamptz not null default now());
alter table public.innovation_demo_showcase enable row level security;
revoke all on public.innovation_demo_showcase from public,anon,authenticated;
grant select on public.innovation_demo_showcase to authenticated,anon;
grant insert(pitch_id,event_id,title,summary,ask,published) on public.innovation_demo_showcase to authenticated;
grant update(published) on public.innovation_demo_showcase to authenticated;
grant all on public.innovation_demo_showcase to service_role;
create policy innovation_demo_showcase_published on public.innovation_demo_showcase for select to anon,authenticated using(published and exists(select 1 from public.innovation_demo_events e where e.id=event_id and e.published));
create policy innovation_demo_showcase_staff_read on public.innovation_demo_showcase for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_showcase_staff_add on public.innovation_demo_showcase for insert to authenticated with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_demo_showcase_staff_edit on public.innovation_demo_showcase for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));

create schema if not exists innovation_private;
revoke all on schema innovation_private from public,anon,authenticated;
create function innovation_private.sync_showcase() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='innovation_demo_showcase' then
  if new.published and not exists(select 1 from public.innovation_demo_pitches p where p.id=new.pitch_id and p.event_id=new.event_id and p.showcase_consent and p.status in ('selected','presented') and p.title=new.title and p.summary=new.summary and p.ask=new.ask) then raise exception 'Showcase requires a selected consenting pitch and matching approved copy'; end if;
 else
  if not new.showcase_consent or new.status not in ('selected','presented') then update public.innovation_demo_showcase set published=false where pitch_id=new.id and published; end if;
 end if;
 return new;
end $$;
revoke all on function innovation_private.sync_showcase() from public,anon,authenticated;
create trigger innovation_showcase_validate before insert or update on public.innovation_demo_showcase for each row execute function innovation_private.sync_showcase();
create trigger innovation_showcase_revoke after update of showcase_consent,status on public.innovation_demo_pitches for each row execute function innovation_private.sync_showcase();
create index innovation_demo_showcase_event_idx on public.innovation_demo_showcase(event_id);
insert into public.innovation_learning(title,track,minutes,summary,content,sort_order,published) values
('AI for real work','AI & automation',25,'Start with a repetitive, measurable task rather than buying tools first.','1. Map a repetitive office process: inputs, decisions, outputs and failure points.
2. Use an AI assistant on fictional or anonymised examples to draft a template.
3. Verify facts and calculations against the source; keep a human approval step.
4. Compare time and error rates before and after. Never paste confidential client data without permission.
Practice: draft a workflow and measure three runs. Reflection: what still needs human review?',1,true),
('Build a useful website','Web & business systems',30,'Create an accessible, focused online service for a real customer.','1. Identify one user, one problem and one action.
2. Sketch a mobile-first landing page with clear contact or enquiry flow.
3. Use a site builder or HTML/CSS; validate forms on the server.
4. Test on mobile, keyboard navigation and slow connections. Use licensed assets.
Practice: build a one-page prototype and ask two people to complete the main action.',2,true),
('Cybersecurity essentials','Cybersecurity',25,'Make safety part of every digital product.','1. Identify sensitive data and collect only what is required.
2. Use unique passwords, MFA, role-based access and tested backups.
3. Patch dependencies and review access permissions.
4. Test only systems you own or have permission to test. Plan incident reporting and recovery.
Practice: create a risk register with owner, likelihood, impact and mitigation.',3,true),
('Find a business worth building','Entrepreneurship',25,'Validate demand before investing in software.','1. Choose a customer segment and write the specific problem.
2. Interview potential customers without selling your idea first.
3. Record how they solve it now, frequency, cost and willingness to pay.
4. Test a small manual service, set a price and measure uptake.
Practice: prepare five interview questions and one testable hypothesis.',4,true),
('Digital marketing that converts','Marketing',20,'Build an audience around a real customer need.','1. Define audience, offer, channel and conversion goal.
2. Plan three educational posts and a clear call to action.
3. Test TikTok or other social channels with original content and consented imagery.
4. Measure qualified enquiries and conversion, not just views. Avoid spam and misleading claims.
Practice: create a seven-day content plan and a simple tracking sheet.',5,true),
('African digital ownership','Digital infrastructure',25,'Understand control, interoperability and sustainable operations.','1. Map data, hosting, domain, code and supplier dependencies.
2. Use portable formats, documented APIs, backups and a migration plan.
3. Compare local and global providers for cost, reliability, privacy and jurisdiction.
4. Build local capability through documentation, training and partnerships.
Practice: draw an architecture map and identify three ways to reduce lock-in.',6,true),
('Prototype to pilot','Launchpad',30,'Turn a validated problem into a small measurable pilot.','1. Agree on success criteria with a potential customer.
2. Build the smallest prototype that tests the core assumption.
3. Set up access controls, consent and support processes.
4. Run a time-limited pilot and record outcomes, defects and feedback.
Practice: write a two-week pilot plan with an owner and measurable target.',7,true),
('Prepare a credible pitch','Demo Day',20,'Explain the problem, evidence and next step without inflated claims.','1. State the problem and intended users.
2. Show validation evidence and a working demo if available.
3. Explain costs, business model, risks and implementation plan.
4. End with a specific ask: mentor, pilot customer, partner or funding discussion.
Practice: prepare a three-minute pitch and answer likely objections. Do not promise returns or guaranteed funding.',8,true);
insert into public.innovation_demo_events(title,description,format) values ('Africa Youth Innovation Network — First Demo Day','Proposed March 2027 showcase for working prototypes, businesses and collaborative projects. Date, venue, reviewers and partner participation are subject to confirmation.','To be confirmed');
