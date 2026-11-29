CREATE OR REPLACE VIEW public.public_residences AS  SELECT id,
    name,
    address,
    description,
    price,
    capacity,
    amenities,
    image_url,
    campus,
    distance_from_campus,
    room_type,
    featured,
    available_spots
   FROM public.reskonnect_public_catalog_v
  WHERE is_visible = true;
CREATE OR REPLACE VIEW public.public_student_accommodation_market_v AS  SELECT COALESCE(m.canonical_province, NULLIF(TRIM(BOTH FROM r.province), ''::text), 'Unknown'::text) AS province,
    COALESCE(m.canonical_campus, NULLIF(TRIM(BOTH FROM r.campus), ''::text), 'Unspecified'::text) AS campus,
    count(*)::integer AS residence_count,
    COALESCE(sum(r.capacity), 0::bigint)::integer AS advertised_capacity,
    COALESCE(sum(GREATEST(COALESCE(r.available_spots, 0), 0)), 0::bigint)::integer AS advertised_available_spots,
    min(r.price) FILTER (WHERE r.price > 0::numeric) AS min_advertised_price,
    round(avg(r.price) FILTER (WHERE r.price > 0::numeric), 2) AS avg_advertised_price,
    max(r.price) FILTER (WHERE r.price > 0::numeric) AS max_advertised_price,
    count(*) FILTER (WHERE r.accepts_nsfas)::integer AS nsfas_accepting_residences,
    count(*) FILTER (WHERE r.accepts_private)::integer AS private_accepting_residences,
    count(*) FILTER (WHERE COALESCE(r.has_wifi, false))::integer AS wifi_residences,
    count(*) FILTER (WHERE COALESCE(r.is_furnished, false))::integer AS furnished_residences,
    max(r.updated_at) AS data_updated_at
   FROM public.reskonnect_public_catalog_v r
     LEFT JOIN seo_campus_market_map m ON m.source_campus = NULLIF(TRIM(BOTH FROM r.campus), ''::text)
  WHERE COALESCE(r.is_visible, true)
  GROUP BY (COALESCE(m.canonical_province, NULLIF(TRIM(BOTH FROM r.province), ''::text), 'Unknown'::text)), (COALESCE(m.canonical_campus, NULLIF(TRIM(BOTH FROM r.campus), ''::text), 'Unspecified'::text));
CREATE OR REPLACE VIEW public.residences_public AS  SELECT id,
    name,
    description,
    created_at,
    updated_at
   FROM public.reskonnect_public_catalog_v;
CREATE OR REPLACE VIEW public.reskonnect_city_coverage_v AS  SELECT lower(btrim(r.city)) AS city_key,
    min(r.city) AS city,
    count(*)::integer AS published_residences,
    count(*) FILTER (WHERE GREATEST(COALESCE(r.price, 0::numeric), COALESCE(r.private_price, 0::numeric)) > 0::numeric)::integer AS published_private_rent_references,
    count(*) FILTER (WHERE r.accepts_nsfas IS TRUE)::integer AS accepts_nsfas_count,
    count(*) FILTER (WHERE r.reservations_2027_open IS TRUE)::integer AS reservation_interest_2027_count,
    count(*) FILTER (WHERE r.available_spots > 0)::integer AS reported_spots_listings,
    count(*) FILTER (WHERE q.has_photo_reference IS TRUE)::integer AS photo_reference_listings,
    count(*) FILTER (WHERE q.has_verified_private_price IS TRUE)::integer AS verified_price_listings,
    count(*) FILTER (WHERE q.has_verified_location IS TRUE)::integer AS verified_location_listings,
    count(*) FILTER (WHERE q.marketplace_review_ready IS TRUE)::integer AS review_ready_listings
   FROM public.reskonnect_public_catalog_v r
     LEFT JOIN reskonnect_marketplace_readiness_v q ON q.residence_id = r.id
  WHERE r.is_visible IS TRUE AND NULLIF(btrim(r.city), ''::text) IS NOT NULL
  GROUP BY (lower(btrim(r.city)));
CREATE OR REPLACE VIEW public.reskonnect_discovery_inventory_v AS  SELECT r.id AS residence_id,
    r.name,
    r.city,
    r.place_label,
    r.campus,
    r.price AS listing_price,
    r.available_spots AS reported_available_spots,
    COALESCE(rt.room_type_count, 0::bigint) AS room_type_count,
        CASE
            WHEN rt.room_type_count > 0 THEN rt.available_beds
            ELSE r.available_spots
        END AS visible_available_beds,
        CASE
            WHEN rt.room_type_count > 0 THEN rt.min_private_price
            ELSE r.private_price
        END AS visible_private_price,
        CASE
            WHEN rt.room_type_count > 0 THEN 'room_type_reported'::text
            ELSE 'listing_reported'::text
        END AS availability_source,
    r.is_visible
   FROM public.reskonnect_public_catalog_v r
     LEFT JOIN LATERAL ( SELECT count(*) AS room_type_count,
            sum(t.available_beds)::integer AS available_beds,
            COALESCE(min(t.private_price) FILTER (WHERE t.available_beds > 0 AND t.private_price > 0::numeric), min(t.private_price) FILTER (WHERE t.private_price > 0::numeric)) AS min_private_price
           FROM residence_room_types t
          WHERE t.residence_id = r.id AND t.academic_year = COALESCE(r.pricing_year, 2027) AND t.is_active) rt ON true
  WHERE r.is_visible = true;
CREATE OR REPLACE VIEW public.reskonnect_guest_residences_v AS  SELECT id,
    name,
    slug,
    city,
    province,
    campus,
    canonical_city,
    canonical_province,
    COALESCE(NULLIF(canonical_city, ''::text), NULLIF(city, ''::text), NULLIF(province, ''::text), 'South Africa'::text) AS address,
    NULL::double precision AS latitude,
    NULL::double precision AS longitude,
    NULL::text AS raw_address,
    NULL::text AS canonical_address,
    NULL::text AS google_maps_url,
    NULL::text AS geocode_query,
    NULL::text AS geocoder_display_name,
    NULL::text AS description,
    NULL::text AS place_label,
    NULL::text AS virtual_tour_url,
    NULL::text AS distance_from_campus,
    price,
    capacity,
    available_spots,
    amenities,
    image_url,
    images,
    featured,
    display_order,
    room_type,
    is_visible,
    verification_level,
    trusted,
    is_trusted,
    quality_grade,
    room_types,
    section_category,
    accepts_university,
    accepts_tvet,
    accepts_private,
    accepts_nsfas,
    institution_tags,
    category,
    gender,
    singles_available,
    is_tut_accredited,
    is_furnished,
    has_wifi,
    has_parking,
    lease_period,
    deposit_amount,
    utilities_included,
    is_featured,
    featured_rank,
    is_spotlight,
    spotlight_rank,
    audience_tags,
    private_price,
    nsfas_price,
    reservations_2027_open,
    promo_active,
    promo_title,
    promo_badge,
    promo_price,
    promo_room_type,
    promo_starts_at,
    promo_ends_at,
    pricing_year,
    price_verified_at,
    cover_image_url,
    studio_image_url,
    brand_badge,
    brand_primary_color,
    brand_accent_color,
    public_brand_card_enabled,
    service_ready,
    premium_eligible,
    listing_relationship,
    discovery_placement,
    location_verification_status,
    location_quality_score,
    map_hidden
   FROM public.reskonnect_public_catalog_v
  WHERE is_visible IS TRUE;
CREATE OR REPLACE VIEW public.resmap_discovery_readiness AS  SELECT id,
    name,
    (EXISTS ( SELECT 1
           FROM resmap_residence_media m
          WHERE m.residence_id = r.id AND m.is_published)) AS has_media,
    (EXISTS ( SELECT 1
           FROM resmap_residence_media m
          WHERE m.residence_id = r.id AND m.is_published AND m.media_type = 'tour_360'::text)) AS has_360,
    (EXISTS ( SELECT 1
           FROM resmap_digital_twins d
          WHERE d.residence_id = r.id AND d.is_published)) AS has_digital_twin,
    (EXISTS ( SELECT 1
           FROM resmap_rooms rm
          WHERE rm.residence_id = r.id AND rm.is_published)) AS has_room_visual,
    (EXISTS ( SELECT 1
           FROM resmap_rooms rm
          WHERE rm.residence_id = r.id AND rm.is_published AND rm.reservable)) AS has_interactive_reservation,
    location_verification_status,
    location_quality_score
   FROM public.reskonnect_public_catalog_v r;
CREATE OR REPLACE VIEW public.trusted_residences_safe AS  SELECT id,
    name,
    COALESCE(trusted, false) AS trusted,
    created_at
   FROM public.reskonnect_public_catalog_v;
CREATE OR REPLACE FUNCTION public.get_public_accreditation_residences(p_residence_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(residence_id uuid, name text, slug text, address text, city text, province text, campus text, image_url text, accepts_nsfas boolean, accreditation_verified boolean, accreditation_status text, accreditation_authority text, accreditation_reference text, accreditation_valid_until date, official_grade text, grade_valid_until date, verified_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    r.id,
    r.name,
    r.slug,
    case when (auth.uid() IS NOT NULL AND NOT coalesce((auth.jwt()->>'is_anonymous')::boolean,false)) then r.address else coalesce(nullif(r.canonical_city,''),nullif(r.city,''),nullif(r.province,''),'South Africa') end,
    r.city,
    r.province,
    r.campus,
    coalesce(r.cover_image_url,r.image_url,case when coalesce(array_length(r.images,1),0)>0 then r.images[1] else null end),
    coalesce(r.accepts_nsfas,false),
    (c.official_verified_at is not null
      and c.external_status='accredited_active'
      and c.accreditation_valid_until is not null
      and c.accreditation_valid_until >= current_date) as accreditation_verified,
    case when c.official_verified_at is not null then c.external_status else 'unknown' end,
    case when c.official_verified_at is not null then c.accreditation_authority else null end,
    case when c.official_verified_at is not null then c.official_accreditation_reference else null end,
    case when c.official_verified_at is not null then c.accreditation_valid_until else null end,
    case when c.official_verified_at is not null then c.official_grade else null end,
    case when c.official_verified_at is not null then c.grade_valid_until else null end,
    c.official_verified_at
  from public.residences r
  left join public.accommodation_compliance_cases c on c.residence_id=r.id
  where coalesce(r.is_visible,true)=true
    and (p_residence_id is null or r.id=p_residence_id)
  order by r.featured_rank desc nulls last, r.name;
$function$;
CREATE OR REPLACE FUNCTION public.virtual_tour_public_snapshot(p_public_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare v_pub public.virtual_tour_publications%rowtype; v_res jsonb; v_snap jsonb; begin if not coalesce((select public_viewer_enabled from public.virtual_tour_settings where id=1),true) then return '{}'::jsonb; end if; select * into v_pub from public.virtual_tour_publications where public_token=p_public_token and status='published' and (valid_until is null or valid_until>now()) order by published_at desc limit 1; if v_pub.id is null or v_pub.snapshot is null or v_pub.snapshot='{}'::jsonb then return '{}'::jsonb; end if;
 -- A published token must not expose a residence after the listing has been hidden.
 -- Standalone published workspaces with no residence stay publicly viewable.
 if v_pub.residence_id is not null and not exists (
   select 1 from public.residences r
   where r.id = v_pub.residence_id and r.is_visible = true
 ) then return '{}'::jsonb; end if;
 if v_pub.residence_id is not null then select jsonb_build_object('id',r.id,'name',r.name,'slug',r.slug,'campus',r.campus,'address',coalesce(r.canonical_address,r.address),'cover_image_url',coalesce(r.cover_image_url,r.image_url),'price',r.price,'available_spots',r.available_spots,'accepts_nsfas',r.accepts_nsfas) into v_res from public.residences r where r.id=v_pub.residence_id and r.is_visible=true; else v_res:=null; end if; if v_pub.residence_id is not null and not (auth.uid() IS NOT NULL AND NOT coalesce((auth.jwt()->>'is_anonymous')::boolean,false)) then return '{}'::jsonb; end if; v_snap:=v_pub.snapshot; return jsonb_build_object('tour',coalesce(v_snap->'tour','{}'::jsonb),'workspace',coalesce(v_snap->'workspace',jsonb_build_object('type',coalesce(v_snap->'tour'->>'workspace_type','residence'),'label',v_snap->'tour'->>'title')),'residence',v_res,'scenes',coalesce(v_snap->'scenes','[]'::jsonb),'connections',coalesce(v_snap->'connections','[]'::jsonb),'hotspots',coalesce(v_snap->'hotspots','[]'::jsonb),'publication',jsonb_build_object('version_number',coalesce(v_pub.version_number,v_pub.version_no),'published_at',v_pub.published_at,'valid_until',v_pub.valid_until)); end $function$;
-- Deny all raw listing rows to public and anonymous-auth sessions; the allowlisted view remains public.
ALTER TABLE public.residences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS residence_exact_location_requires_account ON public.residences;
CREATE POLICY residence_exact_location_requires_account ON public.residences AS RESTRICTIVE FOR SELECT TO anon,authenticated USING ((auth.uid() IS NOT NULL AND NOT coalesce((auth.jwt()->>'is_anonymous')::boolean,false)));
-- Public readiness only publishes booleans and scores for visible listings.
ALTER VIEW public.reskonnect_marketplace_readiness_v SET (security_invoker=false,security_barrier=true);
-- Prevent public access to geometry linked to residence navigation.
ALTER TABLE public.resmap_transport_routes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS residence_transport_geometry_requires_account ON public.resmap_transport_routes;
CREATE POLICY residence_transport_geometry_requires_account ON public.resmap_transport_routes AS RESTRICTIVE FOR SELECT TO anon,authenticated USING ((auth.uid() IS NOT NULL AND NOT coalesce((auth.jwt()->>'is_anonymous')::boolean,false)));
