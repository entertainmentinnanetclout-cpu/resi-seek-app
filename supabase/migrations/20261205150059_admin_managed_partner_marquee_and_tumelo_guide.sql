alter table public.partner_showcase add column if not exists show_in_marquee boolean not null default false;
alter table public.partner_content add column if not exists featured_guide jsonb not null default '{}'::jsonb;
update public.partner_showcase set show_in_marquee=true where slug='start-to-up';
insert into public.partner_showcase (slug,name,relationship_type,short_label,logo_url,website_url,is_featured,is_published,show_in_marquee,sort_order)
values ('tumelo-sithole','Tumelo Sithole','strategic_collaborator','Career & Education collaborator','/logo.png','https://www.reskonnect.org/career-education/tumelo',true,true,true,2),
('campbites','Campbites','partner','Partner','',null,true,true,true,1)
on conflict (slug) do nothing;
