CREATE VIEW public.reskonnect_guest_residences_v WITH (security_barrier=true) AS
SELECT id,name,slug,city,province,campus,canonical_city,canonical_province,
       coalesce(nullif(canonical_city,''),nullif(city,''),nullif(province,''),'South Africa') AS address,
       NULL::double precision AS latitude,NULL::double precision AS longitude,
       NULL::text AS raw_address,NULL::text AS canonical_address,NULL::text AS google_maps_url,
       NULL::text AS geocode_query,NULL::text AS geocoder_display_name,
       NULL::text AS description,NULL::text AS place_label,NULL::text AS virtual_tour_url,
       NULL::text AS distance_from_campus,
       price,capacity,available_spots,amenities,image_url,images,featured,display_order,room_type,is_visible,
       verification_level,trusted,is_trusted,quality_grade,room_types,section_category,accepts_university,accepts_tvet,
       accepts_private,accepts_nsfas,institution_tags,category,gender,singles_available,is_tut_accredited,is_furnished,
       has_wifi,has_parking,lease_period,deposit_amount,utilities_included,is_featured,featured_rank,is_spotlight,
       spotlight_rank,audience_tags,private_price,nsfas_price,reservations_2027_open,promo_active,promo_title,
       promo_badge,promo_price,promo_room_type,promo_starts_at,promo_ends_at,pricing_year,price_verified_at,
       cover_image_url,studio_image_url,brand_badge,brand_primary_color,brand_accent_color,public_brand_card_enabled,
       service_ready,premium_eligible,listing_relationship,discovery_placement,location_verification_status,
       location_quality_score,map_hidden
FROM public.residences WHERE is_visible IS TRUE;
REVOKE ALL ON public.reskonnect_guest_residences_v FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.reskonnect_guest_residences_v TO anon,authenticated,service_role;
COMMENT ON VIEW public.reskonnect_guest_residences_v IS 'Area-only guest catalog. Precise location columns deliberately null or omitted. Existing legacy raw endpoints still require independent privacy cutover.';