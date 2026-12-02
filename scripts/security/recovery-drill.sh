#!/usr/bin/env bash
# CI-only synthetic recovery drill. Never uses an external database or credential.
set -euo pipefail
image='postgres:16'
name="rk-recovery-$RANDOM-$$"
scratch="$(mktemp -d)"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$scratch"; }
trap cleanup EXIT
docker pull "$image"
docker image inspect "$image" --format '{{json .RepoDigests}}'
docker run -d --name "$name" --network none --env POSTGRES_HOST_AUTH_METHOD=trust "$image" >/dev/null
for i in $(seq 1 60); do
  if docker exec "$name" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$name" pg_isready -U postgres
docker exec "$name" createdb -U postgres rk_fixture
docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -U postgres -d rk_fixture <<'SQL'
create role rk_fixture_student nologin;
create table reservations(id integer primary key, owner_id integer not null, amount_cents integer not null check(amount_cents>0), idempotency_key text not null unique);
insert into reservations values (1,101,350000,'fixture-a'),(2,202,400000,'fixture-b');
create table documents(id integer primary key, reservation_id integer references reservations(id), checksum text not null);
insert into documents values (1,1,'synthetic-checksum-a'),(2,2,'synthetic-checksum-b');
alter table reservations enable row level security;
create policy own_reservation on reservations for select to rk_fixture_student using(owner_id=current_setting('rk.fixture.owner')::integer);
grant select on reservations to rk_fixture_student;
SQL
started=$(date +%s)
docker exec "$name" pg_dump -U postgres -Fc -d rk_fixture > "$scratch/fixture.dump"
test -s "$scratch/fixture.dump"
docker exec "$name" createdb -U postgres rk_restored
docker exec -i "$name" pg_restore -U postgres --exit-on-error -d rk_restored < "$scratch/fixture.dump"
digest() {
  docker exec "$name" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$1" -Atc \
   "select md5((select string_agg(row_to_json(r)::text,',' order by r.id) from reservations r)||'|'||(select string_agg(row_to_json(d)::text,',' order by d.id) from documents d));"
}
test "$(digest rk_fixture)" = "$(digest rk_restored)"
docker exec -i "$name" psql -X -v ON_ERROR_STOP=1 -U postgres -d rk_restored <<'SQL'
do $verify$
begin
 if (select count(*) from reservations)<>2 or (select count(*) from documents)<>2 then raise exception 'Fixture count mismatch';end if;
 begin
  insert into reservations values(3,101,350000,'fixture-a');
  raise exception 'Duplicate request accepted';
 exception when unique_violation then null;
 end;
end $verify$;
set role rk_fixture_student;
set rk.fixture.owner='101';
do $verify$
begin
 if (select count(*) from reservations)<>1 or exists(select 1 from reservations where owner_id=202) then raise exception 'Restored RLS failed';end if;
end $verify$;
reset role;
SQL
printf 'PASS synthetic backup/restore: matching data hashes, foreign-key records, duplicate protection and restored RLS; elapsed %s seconds.\n' "$(($(date +%s)-started))"
echo 'Not a production backup restore or measured production RPO/RTO.'
