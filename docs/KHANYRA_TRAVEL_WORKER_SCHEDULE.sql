-- Wake the private worker in bounded batches; it returns without making
-- external requests until dedicated providers are configured.
select cron.schedule('khanyisa-travel-worker','7-59/15 * * * *',$job$
 select net.http_post(
 url:='https://mefjzkhobkltlbmhusdh.supabase.co/functions/v1/khanyisa-travel-worker',
 headers:=jsonb_build_object('Content-Type','application/json','x-resmap-cron-token',(select secret_value from public.adminos_scheduler_secrets where secret_key='resmap_geocode_worker')),
 body:='{"action":"tick"}'::jsonb,
 timeout_milliseconds:=35000)
 $job$);
