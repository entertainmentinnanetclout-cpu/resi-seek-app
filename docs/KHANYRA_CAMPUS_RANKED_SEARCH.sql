create or replace function public.rk_khanyisa_campus_candidates(p_terms text[] default '{}',p_max_price numeric default null,p_min_price numeric default null,p_funding text default null,p_room text default null,p_amenities text[] default '{}',p_campus text default null,p_priority boolean default false,p_mode text default 'walk',p_max_km numeric default null,p_max_minutes integer default null) returns table(id uuid,slug text,name text,city text,campus text,price numeric,price_verified boolean,accepts_nsfas boolean,room_type text,room_types text[],amenities jsonb,discovery_placement text,photo_ready boolean,drive_km numeric,drive_min integer,walk_km numeric,walk_min integer,bike_km numeric,bike_min integer)
language sql stable security invoker set search_path='' as $$
select r.id,r.slug,r.name,coalesce(r.canonical_city,r.city,r.province) as city,r.campus,case when coalesce(nullif(r.private_price,0),nullif(r.price,0))>0 then coalesce(nullif(r.private_price,0),nullif(r.price,0)) else null end as price,r.price_verified_at is not null as price_verified,r.accepts_nsfas,r.room_type,r.room_types,r.amenities,r.discovery_placement,(coalesce(r.cover_image_url,'') ~* '^https://' or coalesce(r.image_url,'') ~* '^https://' or cardinality(r.images)>0) as photo_ready,null::numeric,null::integer,null::numeric,null::integer,null::numeric,null::integer
from public.reskonnect_public_catalog_v r
left join public.resmap_campuses c on c.campus_key=p_campus and c.is_active
where r.is_visible and (cardinality(p_terms)>0 or p_max_price is not null or p_min_price is not null or p_funding is not null or p_room is not null or cardinality(p_amenities)>0 or c.id is not null)
and (p_campus is null or (c.id is not null and (exists(select 1 from unnest(array_append(c.aliases,c.short_name)) a where length(a)>=4 and strpos(lower(concat_ws(' ',r.campus,r.city,r.canonical_city)),lower(a))>0)
or (c.campus_key='tut-pretoria' and lower(coalesce(r.campus,'')) like '%pretoria%main%')
or (c.institution_key in ('tsc','tnc') and c.short_name='Pretoria' and (lower(coalesce(r.campus,'')) like '%arcadia%' or lower(coalesce(r.city,'')) like '%pretoria%')))))
and cardinality(p_terms)<=12 and cardinality(p_amenities)<=12
and not exists(select 1 from unnest(p_terms) t where length(t)>80 or length(t)<2 or strpos(lower(concat_ws(' ',r.name,r.city,r.canonical_city,r.campus,r.province,array_to_string(r.institution_tags,' '))),lower(t))=0)
and (p_max_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0)) between 1 and p_max_price)
and (p_min_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0))>=p_min_price)
and (p_funding is null or (p_funding='nsfas' and r.accepts_nsfas is true) or (p_funding='private' and r.accepts_private is true))
and (p_room is null or strpos(lower(concat_ws(' ',r.room_type,array_to_string(r.room_types,' '))),lower(p_room))>0 or (p_room='single' and r.singles_available>0))
and not exists(select 1 from unnest(p_amenities) a where length(a)<2 or not ((a='wifi' and r.has_wifi is true) or (a='parking' and r.has_parking is true) or (a='furnished' and r.is_furnished is true) or strpos(regexp_replace(lower(coalesce(r.amenities::text,'')),'[^a-z0-9]','','g'),regexp_replace(lower(a),'[^a-z0-9]','','g'))>0))
order by case when r.discovery_placement='promote' then 0 else 1 end,r.name,r.id limit 48;
$$;
revoke all on function public.rk_khanyisa_campus_candidates(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) from public,anon,authenticated;
grant execute on function public.rk_khanyisa_campus_candidates(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) to anon,authenticated;
create or replace function rk_private.khanyisa_ranked_search(p_terms text[] default '{}',p_max_price numeric default null,p_min_price numeric default null,p_funding text default null,p_room text default null,p_amenities text[] default '{}',p_campus text default null,p_priority boolean default false,p_mode text default 'walk',p_max_km numeric default null,p_max_minutes integer default null) returns table(id uuid,slug text,name text,city text,campus text,price numeric,price_verified boolean,accepts_nsfas boolean,room_type text,room_types text[],amenities jsonb,discovery_placement text,photo_ready boolean,drive_km numeric,drive_min integer,walk_km numeric,walk_min integer,bike_km numeric,bike_min integer)
language sql stable security definer set search_path='' as $$
with candidates as (select r.id,r.slug,r.name,coalesce(r.canonical_city,r.city,r.province) as city,r.campus,case when coalesce(nullif(r.private_price,0),nullif(r.price,0))>0 then coalesce(nullif(r.private_price,0),nullif(r.price,0)) else null end as price,r.price_verified_at is not null as price_verified,r.accepts_nsfas,r.room_type,r.room_types,r.amenities,r.discovery_placement,(coalesce(r.cover_image_url,'') ~* '^https://' or coalesce(r.image_url,'') ~* '^https://' or cardinality(r.images)>0) as photo_ready from public.reskonnect_public_catalog_v r
left join public.resmap_campuses c on c.campus_key=p_campus and c.is_active
where r.is_visible and (cardinality(p_terms)>0 or p_max_price is not null or p_min_price is not null or p_funding is not null or p_room is not null or cardinality(p_amenities)>0 or c.id is not null)
and (p_campus is null or (c.id is not null and (exists(select 1 from unnest(array_append(c.aliases,c.short_name)) a where length(a)>=4 and strpos(lower(concat_ws(' ',r.campus,r.city,r.canonical_city)),lower(a))>0)
or (c.campus_key='tut-pretoria' and lower(coalesce(r.campus,'')) like '%pretoria%main%')
or (c.institution_key in ('tsc','tnc') and c.short_name='Pretoria' and (lower(coalesce(r.campus,'')) like '%arcadia%' or lower(coalesce(r.city,'')) like '%pretoria%')))))
and cardinality(p_terms)<=12 and cardinality(p_amenities)<=12
and not exists(select 1 from unnest(p_terms) t where length(t)>80 or length(t)<2 or strpos(lower(concat_ws(' ',r.name,r.city,r.canonical_city,r.campus,r.province,array_to_string(r.institution_tags,' '))),lower(t))=0)
and (p_max_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0)) between 1 and p_max_price)
and (p_min_price is null or coalesce(nullif(r.private_price,0),nullif(r.price,0))>=p_min_price)
and (p_funding is null or (p_funding='nsfas' and r.accepts_nsfas is true) or (p_funding='private' and r.accepts_private is true))
and (p_room is null or strpos(lower(concat_ws(' ',r.room_type,array_to_string(r.room_types,' '))),lower(p_room))>0 or (p_room='single' and r.singles_available>0))
and not exists(select 1 from unnest(p_amenities) a where length(a)<2 or not ((a='wifi' and r.has_wifi is true) or (a='parking' and r.has_parking is true) or (a='furnished' and r.is_furnished is true) or strpos(regexp_replace(lower(coalesce(r.amenities::text,'')),'[^a-z0-9]','','g'),regexp_replace(lower(a),'[^a-z0-9]','','g'))>0))),
ranked as (select a.*,m.drive_km,m.drive_min,m.walk_km,m.walk_min,m.bike_km,m.bike_min
from candidates a left join lateral (
select max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='drive') drive_km,max(e.minutes) filter(where e.mode='drive') drive_min,
max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='walk') walk_km,max(e.minutes) filter(where e.mode='walk') walk_min,
max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='bike') bike_km,max(e.minutes) filter(where e.mode='bike') bike_min
from public.rk_campus_route_evidence e join public.residences r on r.id=e.residence_id join public.resmap_campuses c on c.id=e.campus_id
where r.id=a.id and c.campus_key=p_campus and c.is_active and r.is_visible and c.geocode_source not like '%provisional%'
and (r.location_verification_status in ('manual_verified','google_maps_verified') or (r.location_verification_status='geocoded' and r.geocode_source='khanyra_dedicated_geocoder')) and coalesce(r.location_accuracy_m,9999)<=100
and (e.origin_lat,e.origin_lng,e.destination_lat,e.destination_lng)=(r.latitude,r.longitude,c.latitude,c.longitude)
and e.measured_at>now()-interval '30 days') m on true
where auth.uid() is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false))
select * from ranked z
where (p_max_km is null or case p_mode when 'drive' then z.drive_km when 'bike' then z.bike_km else z.walk_km end<=p_max_km)
and (p_max_minutes is null or case p_mode when 'drive' then z.drive_min when 'bike' then z.bike_min else z.walk_min end<=p_max_minutes)
order by case when p_priority then case p_mode when 'drive' then z.drive_min when 'bike' then z.bike_min else z.walk_min end end nulls last,
case when p_priority then z.drive_min end nulls last,
case when z.discovery_placement='promote' then 0 else 1 end,z.name,z.id limit 48;
$$;
revoke all on function rk_private.khanyisa_ranked_search(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) from public,anon,authenticated;
grant execute on function rk_private.khanyisa_ranked_search(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) to authenticated;
create or replace function public.rk_khanyisa_ranked_search(p_terms text[] default '{}',p_max_price numeric default null,p_min_price numeric default null,p_funding text default null,p_room text default null,p_amenities text[] default '{}',p_campus text default null,p_priority boolean default false,p_mode text default 'walk',p_max_km numeric default null,p_max_minutes integer default null) returns table(id uuid,slug text,name text,city text,campus text,price numeric,price_verified boolean,accepts_nsfas boolean,room_type text,room_types text[],amenities jsonb,discovery_placement text,photo_ready boolean,drive_km numeric,drive_min integer,walk_km numeric,walk_min integer,bike_km numeric,bike_min integer)
language sql stable security invoker set search_path='' as $$
select * from rk_private.khanyisa_ranked_search(p_terms,p_max_price,p_min_price,p_funding,p_room,p_amenities,p_campus,p_priority,p_mode,p_max_km,p_max_minutes);
$$;
revoke all on function public.rk_khanyisa_ranked_search(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) from public,anon,authenticated;
grant execute on function public.rk_khanyisa_ranked_search(text[],numeric,numeric,text,text,text[],text,boolean,text,numeric,integer) to authenticated;
