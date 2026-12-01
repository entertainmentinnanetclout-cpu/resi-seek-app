-- Central residence public contact identity, including future imports.
create or replace function public.rk_enforce_residence_public_contacts()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.contact_email := 'reskonnect@gmail.com';
 new.contact_phone := '0637323192';
 new.whatsapp_phone := '0637323192';
 return new;
end; $$;
revoke all on function public.rk_enforce_residence_public_contacts() from public, anon, authenticated;
drop trigger if exists rk_enforce_residence_public_contacts on public.residences;
create trigger rk_enforce_residence_public_contacts before insert or update of contact_email,contact_phone,whatsapp_phone on public.residences for each row execute function public.rk_enforce_residence_public_contacts();
update public.residences set contact_email='reskonnect@gmail.com',contact_phone='0637323192',whatsapp_phone='0637323192'
where contact_email is distinct from 'reskonnect@gmail.com' or contact_phone is distinct from '0637323192' or whatsapp_phone is distinct from '0637323192';
-- Restrict the raw table to visible records for ordinary signed-in users;
-- existing restrictive real-account policy continues to deny guests.
drop policy if exists rk_residence_visible_or_staff on public.residences;
create policy rk_residence_visible_or_staff on public.residences as restrictive for select to anon, authenticated
using (is_visible is true or public.has_role(auth.uid(),'admin'::public.app_role) or public.has_admin_department_access('accommodation'));
revoke select on public.landlord_applications from anon;
-- Search only the previously approved public catalogue; no contact, exact location or personal data is returned.
create or replace function public.rk_khanyisa_search(p_terms text[] default '{}', p_max_price numeric default null, p_min_price numeric default null, p_funding text default null, p_room text default null, p_amenities text[] default '{}', p_limit integer default 24)
returns table(id uuid,slug text,name text,city text,campus text,price numeric,price_verified boolean,accepts_nsfas boolean,room_type text,room_types text[],amenities jsonb,discovery_placement text,photo_ready boolean)
language sql stable security invoker set search_path='' as $$
 select r.id,r.slug,r.name,coalesce(r.canonical_city,r.city,r.province),r.campus,
 case when coalesce(nullif(r.private_price,0),nullif(r.price,0))>0 then coalesce(nullif(r.private_price,0),nullif(r.price,0)) else null end,
 r.price_verified_at is not null,r.accepts_nsfas,r.room_type,r.room_types,r.amenities,r.discovery_placement,
 (coalesce(r.cover_image_url,'') ~* '^https://' or coalesce(r.image_url,'') ~* '^https://' or cardinality(r.images)>0)
 from public.reskonnect_public_catalog_v r
 where r.is_visible is true
 and (cardinality(p_terms)>0 or p_max_price is not null or p_min_price is not null or p_funding is not null or p_room is not null or cardinality(p_amenities)>0)
 and cardinality(p_terms)<=12 and cardinality(p_amenities)<=12
 and not exists(select 1 from unnest(p_terms) t where length(t)>80 or length(t)<2 or strpos(lower(concat_ws(' ',r.name,r.city,r.canonical_city,r.campus,r.province,array_to_string(r.institution_tags,' '))),lower(t))=0)
 and (p_max_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0)) between 1 and p_max_price)
 and (p_min_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0))>=p_min_price)
 and (p_funding is null or (p_funding='nsfas' and r.accepts_nsfas is true) or (p_funding='private' and r.accepts_private is true))
 and (p_room is null or strpos(lower(concat_ws(' ',r.room_type,array_to_string(r.room_types,' '))),lower(p_room))>0 or (p_room='single' and r.singles_available>0))
 and not exists(select 1 from unnest(p_amenities) a where not (
    (a='wifi' and r.has_wifi is true) or (a='parking' and r.has_parking is true) or (a='furnished' and r.is_furnished is true) or
    strpos(regexp_replace(lower(coalesce(r.amenities::text,'')),'[^a-z0-9]','','g'),regexp_replace(lower(a),'[^a-z0-9]','','g'))>0))
 order by case when r.discovery_placement='promote' then 0 else 1 end, r.name,r.id
 limit greatest(1,least(coalesce(p_limit,24),48));
$$;
revoke all on function public.rk_khanyisa_search(text[],numeric,numeric,text,text,text[],integer) from public, anon, authenticated;
grant execute on function public.rk_khanyisa_search(text[],numeric,numeric,text,text,text[],integer) to anon, authenticated, service_role;
