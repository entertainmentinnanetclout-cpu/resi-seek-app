-- Read-only live audit; run through a privileged operator connection.
-- No personal values or user IDs are emitted; never execute against an unknown project.
begin read only;
set local role authenticated;
set local request.jwt.claims = '{"sub":"fefefefe-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","is_anonymous":false}';
do $test$
declare denied integer:=0;
begin
 if public.can_manage_accommodation_reservations() or public.can_manage_site_content() or public.adminos_is_staff() then raise exception 'Unexpected staff capability';end if;
 if public.has_role('fefefefe-0000-4000-8000-000000000002','admin'::public.app_role) or public.is_admin('fefefefe-0000-4000-8000-000000000002') then raise exception 'Cross-user role disclosure';end if;
 begin perform public.rk_student_360_snapshot('fefefefe-0000-4000-8000-000000000002');raise exception 'Student snapshot did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 begin perform public.rk_export_contacts(0,1);raise exception 'Contact export did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 begin perform public.get_push_targets(array['fefefefe-0000-4000-8000-000000000002'::uuid]);raise exception 'Push target access did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 begin perform public.get_residence_portal_reservations('fefefefe-0000-4000-8000-000000000002',2027);raise exception 'Landlord scope did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 begin perform public.get_student_activity();raise exception 'Student analytics did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 begin perform public.rk_visual_save_page('findmyres','[]'::jsonb,false,null,false);raise exception 'Visual settings did not deny';exception when insufficient_privilege then denied:=denied+1;end;
 if denied<>6 then raise exception 'Expected six authorization denials';end if;
end $test$;
select 'pass' as synthetic_nonstaff_authorization,6 as denied_sensitive_operations,5 as false_staff_or_cross_user_predicates;
rollback;

begin read only;
do $audit$
declare a uuid; b uuid; t text; owner_column text; own_count bigint; other_count bigint; expected_other bigint; expected_own bigint; tested integer:=0; positive_checks integer:=0;
begin
 select p.id into a from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id and r.role::text not in ('student','user')) and exists(select 1 from public.documents d where d.user_id=p.id) and exists(select 1 from public.accommodation_reservations r where r.user_id=p.id) order by p.id limit 1;
 select p.id into b from public.profiles p where p.id<>a and not exists(select 1 from public.user_roles r where r.user_id=p.id and r.role::text not in ('student','user')) and exists(select 1 from public.documents d where d.user_id=p.id) and exists(select 1 from public.accommodation_reservations r where r.user_id=p.id) order by p.id limit 1;
 if a is null or b is null then raise exception 'Two qualifying users not available';end if;
 foreach t in array array['profiles','applications','documents','accommodation_reservations'] loop
 owner_column:=case when t='profiles' then 'id' else 'user_id' end;
 execute format('select count(*) from public.%I where %I=$1',t,owner_column) into expected_own using a;
 execute format('select count(*) from public.%I where %I=$1',t,owner_column) into expected_other using b;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal1','is_anonymous',false)::text,true);
 execute 'set local role authenticated';
 if public.adminos_is_staff() or public.can_manage_accommodation_reservations() then raise exception 'Selected subject is staff';end if;
 execute format('select count(*) from public.%I where %I=$1',t,owner_column) into own_count using a;
 execute format('select count(*) from public.%I where %I=$1',t,owner_column) into other_count using b;
 execute 'reset role';
 if other_count<>0 then raise exception 'Cross-account rows exposed in %',t;end if;
 if expected_own>0 and own_count<>expected_own then raise exception 'Own row visibility mismatch in %',t;end if;
 if expected_other>0 then tested:=tested+1;end if;
 if expected_own>0 then positive_checks:=positive_checks+1;end if;
 end loop;
 if tested<>4 or positive_checks<>4 then raise exception 'Insufficient positive test fixtures';end if;
 perform set_config('rk.audit.tested',tested::text,true);perform set_config('rk.audit.positive',positive_checks::text,true);
end $audit$;
select current_setting('rk.audit.tested')::integer as cross_account_tables_tested,current_setting('rk.audit.positive')::integer as own_visibility_checks,0 as cross_account_rows_exposed;
rollback;

-- Storage access: no object names, document contents or real identities returned.
begin read only;
set local role anon;
set local request.jwt.claims='{"role":"anon"}';
do $test$
begin
 if exists(select 1 from storage.objects where bucket_id in ('adminos-company-documents','adminos-whatsapp-media','application-documents','complaint-attachments','dimpho-model-artifacts','documents','landlord-documents','payment-proofs','property-compliance-evidence','seller-kyc','tour-capture-private','tour-masters-private','user-documents','user-profiles','wil-documents')) then
  raise exception 'Guest private storage listing access detected';
 end if;
end $test$;
select 0 as private_objects_visible_to_guest;
rollback;

begin read only;
do $audit$
declare a uuid; b uuid; own_expected bigint; own_visible bigint; other_expected bigint; other_visible bigint; staff_visible bigint;
begin
 select p.id into a from public.profiles p where not exists(select 1 from public.user_roles r where r.user_id=p.id and r.role::text not in ('student','user')) and exists(select 1 from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=p.id::text) order by p.id limit 1;
 select p.id into b from public.profiles p where p.id<>a and not exists(select 1 from public.user_roles r where r.user_id=p.id and r.role::text not in ('student','user')) and exists(select 1 from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=p.id::text) order by p.id limit 1;
 if a is null or b is null then raise exception 'Storage owner fixtures unavailable';end if;
 select count(*) into own_expected from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=a::text;
 select count(*) into other_expected from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=b::text;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','aal','aal1','is_anonymous',false)::text,true);
 execute 'set local role authenticated';
 if public.adminos_is_staff() then raise exception 'Unexpected staff subject';end if;
 select count(*) into own_visible from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=a::text;
 select count(*) into other_visible from storage.objects o where o.bucket_id='documents' and (storage.foldername(o.name))[1]=b::text;
 select count(*) into staff_visible from storage.objects o where o.bucket_id='adminos-whatsapp-media';
 execute 'reset role';
 if own_expected=0 or other_expected=0 or own_visible<>own_expected or other_visible<>0 or staff_visible<>0 then raise exception 'Storage isolation mismatch';end if;
 perform set_config('rk.audit.storage','passed',true);
end $audit$;
select current_setting('rk.audit.storage') as owner_storage_isolation,0 as other_user_objects_visible,0 as staff_media_objects_visible;
rollback;
