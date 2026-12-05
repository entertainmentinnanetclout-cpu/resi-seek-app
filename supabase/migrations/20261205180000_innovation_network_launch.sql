
-- Isolated seminar operations and consent-based innovation network.
alter table public.seminar_registrations add column if not exists attendance text not null default 'unrecorded' check(attendance in ('unrecorded','attended','absent'));
grant update(attendance) on public.seminar_registrations to authenticated;
alter table public.seminar_email_attempts add column if not exists purpose text not null default 'response' check(purpose in ('response','invitation','reminder','followup'));
create table public.seminar_launch_settings(
 id text primary key check(id='youth-2026'),
 teams_url text not null default '' check(char_length(teams_url)<=1800),
 invitation_template text not null default 'Thank you for registering. We look forward to welcoming you to the seminar.' check(char_length(invitation_template)<=1400),
 reminder_template text not null default 'A friendly reminder that our seminar takes place on Thursday, 10 December 2026, from 18:15 to 19:45 SAST.' check(char_length(reminder_template)<=1400),
 followup_template text not null default 'Thank you for your interest in the seminar. Explore the innovation network and submit your ideas through ResKonnect Opportunities.' check(char_length(followup_template)<=1400)
);
insert into public.seminar_launch_settings(id) values ('youth-2026');
alter table public.seminar_launch_settings enable row level security;
revoke all on public.seminar_launch_settings from public,anon,authenticated;
grant select on public.seminar_launch_settings to authenticated;
grant update(teams_url,invitation_template,reminder_template,followup_template) on public.seminar_launch_settings to authenticated;
grant all on public.seminar_launch_settings to service_role;
create policy seminar_settings_read on public.seminar_launch_settings for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')) or public.has_admin_department_access('communications_service'));
create policy seminar_settings_write on public.seminar_launch_settings for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));

create table public.innovation_members(
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check(char_length(trim(display_name)) between 2 and 80),
 organisation text not null default '' check(char_length(organisation)<=120),
 region text not null default '' check(char_length(region)<=100),
 skills text not null default '' check(char_length(skills)<=600),
 learning_goals text not null default '' check(char_length(learning_goals)<=600),
 project text not null default '' check(char_length(project)<=600),
 directory_consent boolean not null default false,
 status text not null default 'pending' check(status in ('pending','approved','withdrawn','declined')),
 created_at timestamptz not null default now()
);
alter table public.innovation_members enable row level security;
revoke all on public.innovation_members from public,anon,authenticated;
grant select on public.innovation_members to authenticated;
grant insert(user_id,display_name,organisation,region,skills,learning_goals,project,directory_consent) on public.innovation_members to authenticated;
grant update(display_name,organisation,region,skills,learning_goals,project,directory_consent,status) on public.innovation_members to authenticated;
grant all on public.innovation_members to service_role;
create policy innovation_members_own on public.innovation_members for select to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()));
create policy innovation_members_directory on public.innovation_members for select to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and status='approved' and directory_consent);
create policy innovation_members_staff on public.innovation_members for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_members_join on public.innovation_members for insert to authenticated with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()) and status='pending');
create policy innovation_members_edit on public.innovation_members for update to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid())) with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and user_id=(select auth.uid()) and status in ('pending','withdrawn'));
create policy innovation_members_moderate on public.innovation_members for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_members_directory_idx on public.innovation_members(status,directory_consent);

create table public.innovation_ideas(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.innovation_members(user_id) on delete cascade,
 title text not null check(char_length(trim(title)) between 5 and 120),
 topic text not null check(char_length(topic) between 2 and 100),
 problem text not null check(char_length(trim(problem)) between 10 and 1500),
 solution text not null check(char_length(trim(solution)) between 10 and 1500),
 skills_needed text not null default '' check(char_length(skills_needed)<=500),
 stage text not null default 'idea' check(stage in ('idea','prototype','operating')),
 share_consent boolean not null default false,
 status text not null default 'pending' check(status in ('pending','approved','withdrawn','declined')),
 created_at timestamptz not null default now()
);
alter table public.innovation_ideas enable row level security;
revoke all on public.innovation_ideas from public,anon,authenticated;
grant select on public.innovation_ideas to authenticated;
grant insert(owner_id,title,topic,problem,solution,skills_needed,stage,share_consent) on public.innovation_ideas to authenticated;
grant update(title,topic,problem,solution,skills_needed,stage,share_consent,status) on public.innovation_ideas to authenticated;
grant all on public.innovation_ideas to service_role;
create policy innovation_ideas_owner on public.innovation_ideas for select to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and owner_id=(select auth.uid()));
create policy innovation_ideas_directory on public.innovation_ideas for select to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and status='approved' and share_consent and exists(select 1 from public.innovation_members m where m.user_id=owner_id and m.status='approved' and m.directory_consent));
create policy innovation_ideas_staff on public.innovation_ideas for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create policy innovation_ideas_submit on public.innovation_ideas for insert to authenticated with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and owner_id=(select auth.uid()) and status='pending' and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status in ('pending','approved')));
create policy innovation_ideas_edit on public.innovation_ideas for update to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and owner_id=(select auth.uid())) with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and owner_id=(select auth.uid()) and status in ('pending','withdrawn'));
create policy innovation_ideas_moderate on public.innovation_ideas for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_ideas_owner_idx on public.innovation_ideas(owner_id);
create index innovation_ideas_directory_idx on public.innovation_ideas(status,share_consent);

create table public.innovation_collaborations(
 id uuid primary key default gen_random_uuid(),
 idea_id uuid not null references public.innovation_ideas(id) on delete cascade,
 requester_id uuid not null references public.innovation_members(user_id) on delete cascade,
 message text not null check(char_length(trim(message)) between 10 and 1000),
 status text not null default 'pending' check(status in ('pending','accepted','declined','withdrawn')),
 created_at timestamptz not null default now(),
 unique(idea_id,requester_id)
);
alter table public.innovation_collaborations enable row level security;
revoke all on public.innovation_collaborations from public,anon,authenticated;
grant select on public.innovation_collaborations to authenticated;
grant insert(idea_id,requester_id,message) on public.innovation_collaborations to authenticated;
grant update(status) on public.innovation_collaborations to authenticated;
grant all on public.innovation_collaborations to service_role;
create policy innovation_collab_read on public.innovation_collaborations for select to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')) or (((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and (requester_id=(select auth.uid()) or exists(select 1 from public.innovation_ideas i where i.id=idea_id and i.owner_id=(select auth.uid())))));
create policy innovation_collab_submit on public.innovation_collaborations for insert to authenticated with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and requester_id=(select auth.uid()) and status='pending' and exists(select 1 from public.innovation_members m where m.user_id=(select auth.uid()) and m.status='approved' and m.directory_consent) and exists(select 1 from public.innovation_ideas i where i.id=idea_id and i.owner_id<>(select auth.uid()) and i.status='approved' and i.share_consent));
create policy innovation_collab_owner_decision on public.innovation_collaborations for update to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and status='pending' and exists(select 1 from public.innovation_ideas i where i.id=idea_id and i.owner_id=(select auth.uid()))) with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and status in ('accepted','declined') and exists(select 1 from public.innovation_ideas i where i.id=idea_id and i.owner_id=(select auth.uid())));
create policy innovation_collab_requester_withdraw on public.innovation_collaborations for update to authenticated using(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and requester_id=(select auth.uid()) and status='pending') with check(((select auth.uid()) is not null and coalesce((select auth.jwt())->>'is_anonymous','false')='false') and requester_id=(select auth.uid()) and status='withdrawn');
create policy innovation_collab_staff on public.innovation_collaborations for update to authenticated using((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'))) with check((public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')));
create index innovation_collab_requester_idx on public.innovation_collaborations(requester_id);
create index innovation_collab_idea_idx on public.innovation_collaborations(idea_id);
