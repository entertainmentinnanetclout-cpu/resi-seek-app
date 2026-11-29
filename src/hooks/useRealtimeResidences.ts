import { useState, useEffect, useMemo } from 'react';
import { supabase, EXTERNAL_SUPABASE_URL, EXTERNAL_SUPABASE_ANON_KEY } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GUEST_RESIDENCE_VIEW, guestResidence } from '@/lib/residenceGuestPrivacy';

const RESIDENCE_CACHE_KEY='rk_public_residences_cache_v6';
const RESIDENCE_CACHE_MAX_AGE_MS=24*60*60*1000;

// Both guests and members browse exactly the same published IDs. This request
// deliberately uses the public API credential, independent of Auth session
// initialization, refresh locks, expired tokens or profile completion.
async function loadPublishedCatalogue(signal:AbortSignal) {
  const rows:any[]=[];
  for(let offset=0;;offset+=500){
    const url=new URL('/rest/v1/'+GUEST_RESIDENCE_VIEW,EXTERNAL_SUPABASE_URL);
    url.searchParams.set('select','*');
    url.searchParams.set('is_visible','eq.true');
    url.searchParams.set('order','id.asc');
    url.searchParams.set('limit','500');
    url.searchParams.set('offset',String(offset));
    const response=await fetch(url,{headers:{apikey:EXTERNAL_SUPABASE_ANON_KEY,Authorization:'Bearer '+EXTERNAL_SUPABASE_ANON_KEY,Accept:'application/json'},signal,cache:'no-store'});
    if(!response.ok)throw new Error('Public accommodation catalogue HTTP '+response.status);
    const page=await response.json();
    if(!Array.isArray(page))throw new Error('Unexpected catalogue response');
    rows.push(...page.map(guestResidence));
    if(page.length<500)break;
  }
  return rows;
}

export const useRealtimeResidences=()=>{
  const {user,isLoading:authLoading}=useAuth();
  const signedIn=!!user&&!user.is_anonymous&&!authLoading;
  const [publicRows,setPublicRows]=useState<any[]>([]);
  const [privateRows,setPrivateRows]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);
  const [refreshKey,setRefreshKey]=useState(0);

  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),25000);
    try{
      for(const v of [1,2,3,4,5])localStorage.removeItem('rk_public_residences_cache_v'+v);
      const cached=JSON.parse(localStorage.getItem(RESIDENCE_CACHE_KEY)||'null');
      if(cached&&Array.isArray(cached.rows)&&cached.rows.length&&Date.now()-Number(cached.savedAt||0)<=RESIDENCE_CACHE_MAX_AGE_MS){
        setPublicRows(cached.rows.map(guestResidence));setLoading(false);
      }
    }catch{}
    setError(null);
    const run=async()=>{
      try{
        const rows=await loadPublishedCatalogue(controller.signal);
        if(!active)return;
        if(!rows.length)throw new Error('The public catalogue returned no published listings.');
        // Render the accommodation immediately. Optional inventory, pricing and
        // readiness failures must never prevent the public catalogue displaying.
        setPublicRows(rows);setLoading(false);
        try{localStorage.setItem(RESIDENCE_CACHE_KEY,JSON.stringify({savedAt:Date.now(),rows}));}catch{}
        const db=supabase as any;
        const [pricing,inventory,readiness]=await Promise.allSettled([
          db.from('residence_room_types').select('id,residence_id,name,academic_year,available_beds,private_price,nsfas_price,promo_price,price_verified_at,deposit,admin_fee,reservation_fee').eq('is_active',true).abortSignal(controller.signal),
          db.from('reskonnect_discovery_inventory_v').select('residence_id,visible_available_beds,visible_private_price,availability_source,room_type_count').abortSignal(controller.signal),
          db.from('reskonnect_marketplace_readiness_v').select('residence_id,readiness_score,marketplace_review_ready,has_photo_reference,has_verified_private_price,has_verified_location,readiness_gaps').abortSignal(controller.signal)
        ]);
        if(!active)return;
        const data=(r:PromiseSettledResult<any>)=>r.status==='fulfilled'&&!r.value.error&&Array.isArray(r.value.data)?r.value.data:[];
        const byRoom=new Map<string,any[]>();
        for(const r of data(pricing)){const list=byRoom.get(r.residence_id)||[];list.push(r);byRoom.set(r.residence_id,list);}
        const byInventory=new Map<string,any>(data(inventory).map((r:any)=>[r.residence_id,r]));
        const byReadiness=new Map<string,any>(data(readiness).map((r:any)=>[r.residence_id,r]));
        setPublicRows(rows.map(r=>{
          const inv=byInventory.get(r.id),price=Number(inv?.visible_private_price||0);
          return {...r,room_pricing:(byRoom.get(r.id)||[]).filter(x=>Number(x.academic_year||2027)===Number(r.pricing_year||2027)),available_spots:inv?.visible_available_beds??r.available_spots,private_price:price>0?price:r.private_price,price:price>0?price:r.price,inventory_source:inv?.availability_source||'listing_reported',listing_readiness:byReadiness.get(r.id)||null,room_type_count:Number(inv?.room_type_count||0)};
        }));
      }catch(err){
        if(active){setError(err instanceof Error?err.message:'Accommodation listings are temporarily unavailable.');setLoading(false);}
      }finally{window.clearTimeout(timeout);}
    };
    void run();
    const refresh=()=>setRefreshKey(x=>x+1);
    window.addEventListener('rk-reconnected',refresh);
    return()=>{active=false;controller.abort();window.clearTimeout(timeout);window.removeEventListener('rk-reconnected',refresh);};
  },[refreshKey]);

  useEffect(()=>{
    setPrivateRows([]);
    if(!signedIn)return;
    let active=true;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),15000);
    void (async()=>{
      try{
        const {data,error}=await (supabase as any).from('residences').select('id,address,canonical_address,latitude,longitude,google_maps_url,place_label,distance_from_campus,description,virtual_tour_url,brand_headline,brand_subheadline,promo_description').eq('is_visible',true).abortSignal(controller.signal);
        if(active&&!error&&Array.isArray(data))setPrivateRows(data);
      }catch{}finally{window.clearTimeout(timer);}
    })();
    return()=>{active=false;controller.abort();window.clearTimeout(timer);};
  },[signedIn,user?.id,refreshKey]);

  const residences=useMemo(()=>{
    if(!signedIn)return publicRows.map(guestResidence);
    const privateById=new Map(privateRows.map(row=>[row.id,row]));
    // Never add a row to the public browsing set via authenticated enrichment.
    return publicRows.map(row=>({...row,...(privateById.get(row.id)||{})}));
  },[publicRows,privateRows,signedIn]);
  return {residences,loading,error,refresh:()=>setRefreshKey(x=>x+1)};
};
