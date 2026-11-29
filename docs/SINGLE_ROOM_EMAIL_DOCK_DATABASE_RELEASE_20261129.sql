-- Apply together with the tested single-room Email Dock release. Existing categories retained.
BEGIN;
ALTER TABLE public.reskonnect_email_response_cases DROP CONSTRAINT reskonnect_email_response_cases_target_kind_check;
ALTER TABLE public.reskonnect_email_response_cases ADD CONSTRAINT reskonnect_email_response_cases_target_kind_check CHECK (target_kind IN ('application','reservation','housing_lead','support_enquiry','single_room'));
ALTER TABLE public.reskonnect_email_templates DROP CONSTRAINT reskonnect_email_templates_target_kind_check;
ALTER TABLE public.reskonnect_email_templates ADD CONSTRAINT reskonnect_email_templates_target_kind_check CHECK (target_kind IN ('application','reservation','housing_lead','support_enquiry','single_room'));
ALTER TABLE public.reskonnect_outbound_emails DROP CONSTRAINT reskonnect_outbound_emails_target_kind_check;
ALTER TABLE public.reskonnect_outbound_emails ADD CONSTRAINT reskonnect_outbound_emails_target_kind_check CHECK (target_kind IN ('application','reservation','housing_lead','support_enquiry','single_room'));
ALTER TABLE public.reskonnect_whatsapp_handoffs DROP CONSTRAINT reskonnect_whatsapp_handoffs_target_kind_check;
ALTER TABLE public.reskonnect_whatsapp_handoffs ADD CONSTRAINT reskonnect_whatsapp_handoffs_target_kind_check CHECK (target_kind IN ('application','reservation','housing_lead','support_enquiry','single_room'));
CREATE OR REPLACE FUNCTION public.rk_gmail_reserve_send(p_sender text, p_actor uuid, p_kind text, p_target uuid, p_template text, p_request uuid, p_recipient text, p_recipient_user uuid, p_subject text, p_batch uuid, p_snapshot jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
 v_sender text:=lower(btrim(coalesce(p_sender,'')));
 v_policy public.reskonnect_gmail_sender_policies%rowtype;
 v_limit integer;
 v_used bigint;
 v_id uuid;
begin
 if length(v_sender)<6 or length(v_sender)>320 or position('@' in v_sender)<2
    or p_actor is null or p_target is null or p_request is null
    or p_kind not in ('application','reservation','housing_lead','support_enquiry','single_room') then
  return jsonb_build_object('reserved',false,'reason','invalid_send_request');
 end if;
 if not exists(
  select 1 from public.landlord_gmail_connections g
  where g.user_id=p_actor and g.enabled and lower(g.gmail_address)=v_sender
 ) then
  return jsonb_build_object('reserved',false,'reason','sender_not_connected');
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_sender,20261120));
 select * into v_policy from public.reskonnect_gmail_sender_policies where sender_email=v_sender;
 if v_policy.blocked_until>now() then
  return jsonb_build_object('reserved',false,'reason','gmail_temporarily_limited','blocked_until',v_policy.blocked_until);
 end if;
 v_limit:=case when v_policy.tier='workspace_verified' then 1800 else 450 end;
 select count(*) into v_used from public.reskonnect_outbound_emails m
 where lower(m.context_snapshot->>'sender_email')=v_sender
   and m.created_at>=now()-interval '24 hours'
   and m.delivery_status in ('sending','sent','unknown');
 if v_used>=v_limit then
  return jsonb_build_object('reserved',false,'reason','reskonnect_rolling_ceiling',
   'limit',v_limit,'used',v_used);
 end if;
 insert into public.reskonnect_outbound_emails(
  actor_user_id,target_kind,target_id,template_key,idempotency_key,
  recipient_email,recipient_user_id,subject,delivery_status,batch_id,pdf_attached,context_snapshot)
 values(p_actor,p_kind,p_target,p_template,p_request,p_recipient,p_recipient_user,
  p_subject,'sending',p_batch,false,
  jsonb_set(coalesce(p_snapshot,'{}'::jsonb),'{sender_email}',to_jsonb(v_sender),true))
 returning id into v_id;
 return jsonb_build_object('reserved',true,'id',v_id,'limit',v_limit,
  'used',v_used+1,'remaining',greatest(0,v_limit-v_used-1));
exception when unique_violation then
 return jsonb_build_object('reserved',false,'reason','duplicate_request_id');
end
$function$;
COMMIT;
