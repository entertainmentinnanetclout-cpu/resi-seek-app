-- Usage accounting only; no Google Maps content stored.
create table if not exists public.rk_khanyisa_google_budget (
 day date not null, subject text not null, calls integer not null default 0, primary key(day,subject)
);
alter table public.rk_khanyisa_google_budget enable row level security;
revoke all on public.rk_khanyisa_google_budget from public,anon,authenticated;
grant select,insert,update,delete on public.rk_khanyisa_google_budget to service_role;
create or replace function public.rk_khanyisa_google_reserve(p_user uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'UTC')::date; global_calls integer; user_calls integer;
begin
 if p_user is null then return false; end if;
 perform pg_advisory_xact_lock(hashtext('rk-khanyisa-google-daily-budget'));
 select calls into global_calls from public.rk_khanyisa_google_budget where day=d and subject='global';
 select calls into user_calls from public.rk_khanyisa_google_budget where day=d and subject=p_user::text;
 if coalesce(global_calls,0)>=30 or coalesce(user_calls,0)>=5 then return false; end if;
 insert into public.rk_khanyisa_google_budget(day,subject,calls) values(d,'global',1),(d,p_user::text,1)
 on conflict(day,subject) do update set calls=public.rk_khanyisa_google_budget.calls+1;
 delete from public.rk_khanyisa_google_budget where day<d-2;
 return true;
end;$$;
revoke all on function public.rk_khanyisa_google_reserve(uuid) from public,anon,authenticated;
grant execute on function public.rk_khanyisa_google_reserve(uuid) to service_role;
