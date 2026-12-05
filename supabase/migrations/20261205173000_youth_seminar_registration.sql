-- Isolated event intake and email history. No changes to existing residence or application tables.
create table if not exists public.seminar_registrations(
 id uuid primary key,
 full_name text not null check(char_length(trim(full_name)) between 2 and 120),
 email text not null check(char_length(email)<=254 and email=lower(trim(email)) and email ~ '^[^[:space:]@<>;,]+@[^[:space:]@<>;,]+\.[^[:space:]@<>;,]+$'),
 phone text check(phone is null or char_length(phone)<=30),
 participation text not null check(participation in ('Attend and learn','Share a business or project idea','Offer to speak','Collaborate or mentor')),
 topic text not null check(topic in ('AI and automation','Cybersecurity and privacy','Websites and business systems','Entrepreneurship','Digital marketing','African digital infrastructure','2027 innovation network','Other')),
 idea text check(idea is null or char_length(idea)<=1500),
 contact_consent boolean not null check(contact_consent),
 network_opt_in boolean not null default false,
 status text not null default 'received' check(status in ('received','reviewed','closed')),
 created_at timestamptz not null default now()
);
create index if not exists seminar_registrations_created_idx on public.seminar_registrations(created_at desc);
alter table public.seminar_registrations enable row level security;
revoke all on public.seminar_registrations from anon,authenticated;
grant insert(id,full_name,email,phone,participation,topic,idea,contact_consent,network_opt_in) on public.seminar_registrations to anon,authenticated;
grant select on public.seminar_registrations to authenticated;
grant update(status) on public.seminar_registrations to authenticated;
grant all on public.seminar_registrations to service_role;
create policy seminar_public_intake on public.seminar_registrations for insert to anon,authenticated with check(contact_consent and status='received' and now()<'2026-12-10 18:15:00+02'::timestamptz);
create policy seminar_staff_read on public.seminar_registrations for select to authenticated using(public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('communications_service') or public.has_admin_department_access('executive'));
create policy seminar_staff_status on public.seminar_registrations for update to authenticated using(public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive')) with check(public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('executive'));
create table if not exists public.seminar_email_attempts(
 id uuid primary key default gen_random_uuid(),registration_id uuid not null references public.seminar_registrations(id) on delete restrict,
 actor_user_id uuid not null, idempotency_key uuid not null unique, subject text not null,
 delivery_status text not null default 'sending' check(delivery_status in ('sending','sent','failed','unknown')),
 provider_message_id text, failure_code text, created_at timestamptz not null default now(),sent_at timestamptz
);
create index if not exists seminar_email_registration_idx on public.seminar_email_attempts(registration_id,created_at desc);
create index if not exists seminar_email_actor_idx on public.seminar_email_attempts(actor_user_id,created_at desc);
alter table public.seminar_email_attempts enable row level security;
revoke all on public.seminar_email_attempts from anon,authenticated;
grant select on public.seminar_email_attempts to authenticated;
grant all on public.seminar_email_attempts to service_role;
create policy seminar_email_staff_read on public.seminar_email_attempts for select to authenticated using(public.has_admin_department_access('student_opportunities') or public.has_admin_department_access('communications_service') or public.has_admin_department_access('executive'));
-- A pending/uncertain send blocks another send until an authorised administrator reconciles it.
create unique index if not exists seminar_email_pending_idx on public.seminar_email_attempts(registration_id) where delivery_status in ('sending','unknown');
-- Draft posts only. Original artwork is to be uploaded in the existing admin editors before enabling.
insert into public.hero_slides(title,description,image_url,cta_text,cta_link,display_order,is_active,slide_location)
select '1st Year End Youth Entrepreneurship & Innovation Seminar','Thursday, 10 December 2026 | 18:15–19:45 SAST | Microsoft Teams. Hosted by ResKonnect and Start to Up Innovations.','','Register now','/opportunities#youth-seminar',coalesce((select max(display_order)+1 from public.hero_slides),0),false,'landing'
where not exists(select 1 from public.hero_slides where cta_link='/opportunities#youth-seminar');
insert into public.site_announcements(title,subtitle,body,badge,cta_label,cta_url,image_url,graphic_variant,audience,is_active,dismissible,priority,ends_at,display_surface,width_px,poster_only,show_frequency)
select '1st Year End Youth Entrepreneurship & Innovation Seminar','Thursday, 10 December 2026 · 18:15–19:45 SAST','Join the online Microsoft Teams seminar on AI, entrepreneurship, cybersecurity, digital ownership and the 2027 innovation network. Hosted by ResKonnect and Start to Up Innovations.','YOUTH SEMINAR','Register now','/opportunities#youth-seminar',null,'reskonnect','all',false,true,100,'2026-12-10 18:15:00+02'::timestamptz,'modal',420,false,'once_per_day'
where not exists(select 1 from public.site_announcements where cta_url='/opportunities#youth-seminar');
