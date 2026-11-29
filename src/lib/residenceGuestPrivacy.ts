// Keep guest state and disk cache free of exact residence locations, including after sign-out.
export const GUEST_RESIDENCE_VIEW="reskonnect_guest_residences_v";
export function guestResidence<T extends Record<string,any>>(row:T):T {
 const copy={...row} as Record<string,any>;
 for(const key of ["latitude","longitude","geo","raw_address","canonical_address","google_maps_url","geocode_query","geocoder_display_name","description","place_label","virtual_tour_url","distance_from_campus","contact_email","contact_phone","whatsapp_phone","brand_headline","brand_subheadline","promo_description"])copy[key]=null;
 copy.address=row.canonical_city||row.city||row.province||"South Africa";
 return copy as T;
}
