
-- Private route evidence, never raw route geometry in the public catalogue.
create table if not exists public.rk_campus_route_evidence(
 residence_id uuid not null references public.residences(id) on delete cascade,
 campus_id uuid not null references public.resmap_campuses(id) on delete cascade,
 mode text not null check(mode in ('drive','walk','bike')),
 distance_m integer not null check(distance_m>=0),
 minutes integer generated always as (ceil(distance_m::numeric / case mode when 'walk' then (5000::numeric/60) when 'bike' then 250 else 500 end)::integer) stored,
 origin_lat double precision not null, origin_lng double precision not null,
 destination_lat double precision not null, destination_lng double precision not null,
 provider text not null check(provider not in ('geodesic-fallback','straight_line_haversine')),
 measured_at timestamptz not null default now(),
 primary key(residence_id,campus_id,mode)
);
alter table public.rk_campus_route_evidence enable row level security;
revoke all on public.rk_campus_route_evidence from public,anon,authenticated;
grant select,insert,update,delete on public.rk_campus_route_evidence to service_role;

-- Persistent queue for strict property-address / campus geocoding.
create table if not exists public.rk_khanyisa_geocode_jobs(
 entity_type text not null check(entity_type in ('residence','campus')),
 entity_id uuid not null,
 status text not null default 'pending' check(status in ('pending','processing','confirmed','review','retry')),
 attempts integer not null default 0,
 available_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 reason text,
 primary key(entity_type,entity_id)
);
alter table public.rk_khanyisa_geocode_jobs enable row level security;
revoke all on public.rk_khanyisa_geocode_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.rk_khanyisa_geocode_jobs to service_role;

create table if not exists public.rk_khanyisa_route_jobs(
 residence_id uuid not null references public.residences(id) on delete cascade,
 campus_id uuid not null references public.resmap_campuses(id) on delete cascade,
 mode text not null check(mode in ('drive','walk','bike')),
 status text not null default 'pending' check(status in ('pending','processing','confirmed','review','retry')),
 attempts integer not null default 0,
 available_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 reason text,
 origin_lat double precision not null,origin_lng double precision not null,
 destination_lat double precision not null,destination_lng double precision not null,
 primary key(residence_id,campus_id,mode)
);
alter table public.rk_khanyisa_route_jobs enable row level security;
revoke all on public.rk_khanyisa_route_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.rk_khanyisa_route_jobs to service_role;

-- Refresh only serviceable local pairs; distance is used to select candidates,
-- never as the claimed road or walking distance.
create or replace function public.rk_khanyisa_seed_travel_jobs() returns jsonb
language plpgsql security invoker set search_path='' as $$
declare g bigint; a bigint; b bigint;
begin
 insert into public.rk_khanyisa_geocode_jobs(entity_type,entity_id,status,reason)
 select 'residence',r.id,
 case when length(trim(coalesce(r.canonical_address,r.address,'')))<12 then 'review' else 'pending' end,
 case when length(trim(coalesce(r.canonical_address,r.address,'')))<12 then 'Address incomplete' else null end
 from public.residences r where r.is_visible is true and not (
 (r.location_verification_status in ('manual_verified','google_maps_verified') or (r.location_verification_status='geocoded' and r.geocode_source='khanyra_dedicated_geocoder')) and coalesce(r.location_accuracy_m,9999)<=100 and r.latitude between -35 and -22 and r.longitude between 16 and 33)
 on conflict do nothing;
 get diagnostics g=row_count;
 insert into public.rk_khanyisa_geocode_jobs(entity_type,entity_id)
 select 'campus',c.id from public.resmap_campuses c where c.is_active and c.institution_key in ('tut','tnc','tsc')
 and (c.latitude is null or c.longitude is null or c.geocode_source like '%provisional%')
 on conflict do nothing;
 get diagnostics a=row_count;
 insert into public.rk_khanyisa_route_jobs(residence_id,campus_id,mode,origin_lat,origin_lng,destination_lat,destination_lng)
 select r.id,c.id,m.mode,r.latitude,r.longitude,c.latitude,c.longitude
 from public.residences r cross join public.resmap_campuses c cross join (values('drive'),('walk'),('bike')) m(mode)
 where r.is_visible and (r.location_verification_status in ('manual_verified','google_maps_verified') or (r.location_verification_status='geocoded' and r.geocode_source='khanyra_dedicated_geocoder'))
 and coalesce(r.location_accuracy_m,9999)<=100
 and r.latitude between -35 and -22 and r.longitude between 16 and 33
 and c.is_active and c.institution_key in ('tut','tnc','tsc') and c.latitude between -35 and -22 and c.longitude between 16 and 33
 and c.geocode_source not like '%provisional%'
 and 6371.0088*2*asin(sqrt(least(1.0,greatest(0.0,power(sin(radians(c.latitude-r.latitude)/2),2)+cos(radians(r.latitude))*cos(radians(c.latitude))*power(sin(radians(c.longitude-r.longitude)/2),2))))) <=30
 on conflict(residence_id,campus_id,mode) do update set origin_lat=excluded.origin_lat,origin_lng=excluded.origin_lng,destination_lat=excluded.destination_lat,destination_lng=excluded.destination_lng,status='pending',attempts=0,reason=null,available_at=now(),updated_at=now()
 where (public.rk_khanyisa_route_jobs.origin_lat,public.rk_khanyisa_route_jobs.origin_lng,public.rk_khanyisa_route_jobs.destination_lat,public.rk_khanyisa_route_jobs.destination_lng) is distinct from (excluded.origin_lat,excluded.origin_lng,excluded.destination_lat,excluded.destination_lng);
 get diagnostics b=row_count;
 return jsonb_build_object('residence_jobs_added',g,'campus_jobs_added',a,'route_jobs_added_or_reset',b);
end;$$;
revoke all on function public.rk_khanyisa_seed_travel_jobs() from public,anon,authenticated;
grant execute on function public.rk_khanyisa_seed_travel_jobs() to service_role;

create or replace function public.rk_khanyisa_claim_geocode() returns setof public.rk_khanyisa_geocode_jobs
language sql security invoker set search_path='' as $$
 update public.rk_khanyisa_geocode_jobs j set status='processing',attempts=j.attempts+1,updated_at=now()
 from (select entity_type,entity_id from public.rk_khanyisa_geocode_jobs
 where ((status in ('pending','retry') and available_at<=now()) or (status='processing' and updated_at<now()-interval '15 minutes')) and attempts<3
 order by case entity_type when 'campus' then 0 else 1 end,available_at,entity_id limit 1 for update skip locked) q
 where j.entity_type=q.entity_type and j.entity_id=q.entity_id returning j.*;
$$;
revoke all on function public.rk_khanyisa_claim_geocode() from public,anon,authenticated;
grant execute on function public.rk_khanyisa_claim_geocode() to service_role;

create or replace function public.rk_khanyisa_claim_route() returns setof public.rk_khanyisa_route_jobs
language sql security invoker set search_path='' as $$
 update public.rk_khanyisa_route_jobs j set status='processing',attempts=j.attempts+1,updated_at=now()
 from (select residence_id,campus_id,mode from public.rk_khanyisa_route_jobs
 where (((status in ('pending','retry') and available_at<=now()) or (status='processing' and updated_at<now()-interval '15 minutes')) and attempts<3)
 or (status='confirmed' and updated_at<now()-interval '30 days')
 order by available_at,residence_id,campus_id,mode limit 1 for update skip locked) q
 where j.residence_id=q.residence_id and j.campus_id=q.campus_id and j.mode=q.mode returning j.*;
$$;
revoke all on function public.rk_khanyisa_claim_route() from public,anon,authenticated;
grant execute on function public.rk_khanyisa_claim_route() to service_role;

-- Signed-in users may see route metrics for a single selected campus and a
-- bounded result set. No coordinates, contacts, geometries or raw matrix access.
create schema if not exists rk_private;
revoke all on schema rk_private from public,anon,authenticated;
grant usage on schema rk_private to authenticated;
create or replace function rk_private.khanyisa_travel(p_campus text,p_ids uuid[])
returns table(residence_id uuid,drive_km numeric,drive_min integer,walk_km numeric,walk_min integer,bike_km numeric,bike_min integer)
language sql stable security definer set search_path='' as $$
 select r.id,
 max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='drive'),
 max(e.minutes) filter(where e.mode='drive'),
 max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='walk'),
 max(e.minutes) filter(where e.mode='walk'),
 max(round(e.distance_m::numeric/1000,1)) filter(where e.mode='bike'),
 max(e.minutes) filter(where e.mode='bike')
 from public.residences r
 join public.resmap_campuses c on c.campus_key=p_campus and c.is_active
 join public.rk_campus_route_evidence e on e.residence_id=r.id and e.campus_id=c.id
 and (e.origin_lat,e.origin_lng,e.destination_lat,e.destination_lng)=(r.latitude,r.longitude,c.latitude,c.longitude)
 and e.measured_at>now()-interval '30 days'
 where auth.uid() is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
 and cardinality(p_ids) between 1 and 48 and r.id=any(p_ids) and r.is_visible
 and (r.location_verification_status in ('manual_verified','google_maps_verified') or (r.location_verification_status='geocoded' and r.geocode_source='khanyra_dedicated_geocoder')) and coalesce(r.location_accuracy_m,9999)<=100
 and c.geocode_source not like '%provisional%'
 group by r.id;
$$;
revoke all on function rk_private.khanyisa_travel(text,uuid[]) from public,anon,authenticated;
grant execute on function rk_private.khanyisa_travel(text,uuid[]) to authenticated;
create or replace function public.rk_khanyisa_travel(p_campus text,p_ids uuid[])
returns table(residence_id uuid,drive_km numeric,drive_min integer,walk_km numeric,walk_min integer,bike_km numeric,bike_min integer)
language sql stable security invoker set search_path='' as $$
 select * from rk_private.khanyisa_travel(p_campus,p_ids);
$$;
revoke all on function public.rk_khanyisa_travel(text,uuid[]) from public,anon,authenticated;
grant execute on function public.rk_khanyisa_travel(text,uuid[]) to authenticated;
select public.rk_khanyisa_seed_travel_jobs();
