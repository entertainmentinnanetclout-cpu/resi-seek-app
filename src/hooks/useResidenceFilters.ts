import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { residenceMatchesCampus, exactCampusSearch, type InstitutionTypeKey } from "@/constants/institutionOptions";
import {residenceMatchesHousingSearch} from "@/lib/resmap/housingSearchIntent";
import { captureLunaDemandEvent } from "@/lib/lunaGrowth";
import { publicPrivateMonthlyRent, hasVerifiedPrivateRent, hasPropertyPhotoReference, reportedCampusDistanceKm } from "@/lib/residenceListingEvidence";

export interface ResidenceFilters {
  searchQuery: string;
  city: string;
  campus: string;
  /** Scopes campus matching + audience. Set by the guide, never guessed. */
  institutionType?: InstitutionTypeKey;
  category: string;
  gender: string;
  audience: "all" | "university" | "tvet" | "private";
  institutionTag?: string;
  priceMin: number;
  priceMax: number;
  distanceMax: number;
  roomTypes: string[];
  sectionCategory: string;
  nsfasOnly: boolean;
  /** Residence accepts private-paying students (NOT a private rental). */
  privatePayingOnly: boolean;
  tutOnly: boolean;
  singlesOnly: boolean;
  photoOnly: boolean;
  priceVerifiedOnly: boolean;
  furnishedOnly: boolean;
  wifiOnly: boolean;
  parkingOnly: boolean;
  availability: "all" | "available" | "few_spots";
  amenities: string[];
  sortBy: string;
}

const DEFAULT_FILTERS: ResidenceFilters = {
  searchQuery: "",
  city: "all",
  campus: "all",
  institutionType: undefined,
  category: "all",
  gender: "all",
  audience: "all",
  institutionTag: undefined,
  priceMin: 0,
  priceMax: 10000,
  distanceMax: 20,
  roomTypes: [],
  sectionCategory: "all",
  nsfasOnly: false,
  privatePayingOnly: false,
  tutOnly: false,
  singlesOnly: false,
  photoOnly: false,
  priceVerifiedOnly: false,
  furnishedOnly: false,
  wifiOnly: false,
  parkingOnly: false,
  availability: "all",
  amenities: [],
  sortBy: "match",
};

/** A missing rate is unknown, never a free room. Use the publicly displayed
 * private/promotional monthly amount when supplied, and keep funded rates separate. */
const publishedMonthlyPrice = (residence: any): number => publicPrivateMonthlyRent(residence) ?? 0;

export function calculateMatchScore(
  residence: any,
  filters: ResidenceFilters
): number {
  let score = 0;
  let maxScore = 0;

  // Campus match: +30
  if (filters.campus !== "all") {
    maxScore += 30;
    if (residence.campus === filters.campus) score += 30;
  }

  // Price within budget: +25
  if (filters.priceMax < 10000 || filters.priceMin > 0) {
    maxScore += 25;
    const price = publishedMonthlyPrice(residence);
    if (price > 0 && price >= filters.priceMin && price <= filters.priceMax) score += 25;
    else if (price > 0 && (Math.abs(price - filters.priceMin) <= 500 || Math.abs(price - filters.priceMax) <= 500))
      score += 10;
  }

  // Room type match: +20
  if (filters.roomTypes.length > 0) {
    maxScore += 20;
    const resRoomTypes = (residence.room_types || [residence.room_type]).filter(
      Boolean
    );
    const hasMatch = filters.roomTypes.some((rt) =>
      resRoomTypes.some(
        (rrt: string) =>
          rrt.toLowerCase().includes(rt.toLowerCase()) ||
          rt.toLowerCase().includes(rrt.toLowerCase())
      )
    );
    if (hasMatch) score += 20;
  }

  // Distance within range: +15
  if (filters.distanceMax < 20) {
    maxScore += 15;
    const dist = reportedCampusDistanceKm(residence.distance_from_campus);
    if (dist !== null && dist <= filters.distanceMax) score += 15;
    else if (dist !== null && dist <= filters.distanceMax + 2) score += 5;
  }

  // Amenities: +10
  if (filters.amenities.length > 0) {
    maxScore += 10;
    const resAmenities = residence.amenities || [];
    const matchCount = filters.amenities.filter((a) =>
      resAmenities.some(
        (ra: string) => ra.toLowerCase() === a.toLowerCase()
      )
    ).length;
    score += Math.round((matchCount / filters.amenities.length) * 10);
  }

  if (maxScore === 0) return 0;
  return Math.round((score / maxScore) * 100);
}

const normalize = (value: unknown) => String(value ?? "").toLowerCase();

const getInstitutionTags = (residence: any): string[] =>
  Array.isArray(residence.institution_tags) ? residence.institution_tags : [];

const hasTagLike = (residence: any, needles: string[]) => {
  const haystack = [
    residence.name,
    residence.campus,
    residence.address,
    residence.description,
    residence.section_category,
    ...getInstitutionTags(residence),
  ]
    .map(normalize)
    .join(" ");

  return needles.some((needle) => haystack.includes(normalize(needle)));
};

/**
 * Placeholder/demo rows must never sit beside real listings. Real listings are
 * whatever the backend returns minus obvious seed rows.
 */
const MOCK_NAME_RE = /^(example|demo|test|sample|placeholder)\b/i;
export const isMockResidence = (residence: any) =>
  MOCK_NAME_RE.test(String(residence?.name ?? "").trim());

/** Legacy rows created before audience flags existed default to university. */
const acceptsUniversity = (r: any) =>
  r.accepts_university === true ||
  (r.accepts_university == null && r.accepts_tvet !== true && r.accepts_private !== true);

export function useResidenceFilters(residences: any[]) {
  const [filters, setFilters] = useState<ResidenceFilters>(DEFAULT_FILTERS);
  const lastDemandSignature = useRef("");

  const updateFilter = useCallback(
    <K extends keyof ResidenceFilters>(key: K, value: ResidenceFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.searchQuery) count++;
    if (filters.campus !== "all") count++;
    if (filters.city !== "all") count++;
    if (filters.category !== "all") count++;
    if (filters.gender !== "all") count++;
    if (filters.audience !== "all") count++;
    if (filters.institutionTag) count++;
    if (filters.priceMin > 0 || filters.priceMax < 10000) count++;
    if (filters.distanceMax < 20) count++;
    if (filters.roomTypes.length > 0) count++;
    if (filters.sectionCategory !== "all") count++;
    if (filters.nsfasOnly) count++;
    if (filters.privatePayingOnly) count++;
    if (filters.tutOnly) count++;
    if (filters.singlesOnly) count++;
    if (filters.photoOnly) count++;
    if (filters.priceVerifiedOnly) count++;
    if (filters.furnishedOnly) count++;
    if (filters.wifiOnly) count++;
    if (filters.parkingOnly) count++;
    if (filters.availability !== "all") count++;
    if (filters.amenities.length > 0) count++;
    return count;
  }, [filters]);

  const hasActiveFilters = activeFilterCount > 0;

  const cityOptions = useMemo(() => Array.from(new Set(residences.filter(r=>r.is_visible!==false).map(r=>String(r.canonical_city||r.city||"").trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b)),[residences]);

  const filteredResidences = useMemo(() => {
    // Never mix seed/demo rows into real results.
    let filtered = residences.filter((r) => !isMockResidence(r) && r.is_visible!==false);

    if(filters.city!=="all")filtered=filtered.filter(r=>String(r.canonical_city||r.city||"").trim().toLowerCase()===filters.city.toLowerCase());
    if(filters.photoOnly)filtered=filtered.filter(r=>hasPropertyPhotoReference(r));
    if(filters.priceVerifiedOnly)filtered=filtered.filter(r=>hasVerifiedPrivateRent(r));

    // Home search and Find My Res use the same grounded matcher.
    // Supports split location terms, landlord address, real room attributes and safe budget terms.
    if(filters.searchQuery.trim()){const type=filters.institutionType??(filters.audience==="tvet"?"tvet":filters.audience==="university"?"university":filters.audience==="private"?"other":undefined);const campus=exactCampusSearch(filters.searchQuery,type);filtered=filtered.filter(r=>campus?residenceMatchesCampus(r,campus.value,type):residenceMatchesHousingSearch(r,filters.searchQuery));}

    // Campus (fuzzy: backend labels drift, e.g. "Pretoria West (Main Campus)")
    if (filters.campus && filters.campus !== "all") {
      filtered = filtered.filter((r) =>
        residenceMatchesCampus(r, filters.campus, filters.institutionType),
      );
    }

    // Category
    if (filters.category !== "all") {
      filtered = filtered.filter((r) => r.category === filters.category);
    }

    // Gender
    if (filters.gender !== "all") {
      filtered = filtered.filter((r) => r.gender === filters.gender || r.gender === "mixed");
    }

    // Audience (institution type) — admin flags are the source of truth.
    if (filters.audience === "university") {
      filtered = filtered.filter((r) => acceptsUniversity(r));
    } else if (filters.audience === "tvet") {
      filtered = filtered.filter(
        (r) => r.accepts_tvet === true || hasTagLike(r, ["tvet"]),
      );
    } else if (filters.audience === "private") {
      // "private" here = accepts private-paying students, not private rentals.
      filtered = filtered.filter((r) => r.accepts_private === true);
    }

    if (filters.privatePayingOnly) {
      filtered = filtered.filter((r) => r.accepts_private === true);
    }

    if (filters.institutionTag) {
      const tag = filters.institutionTag;
      filtered = filtered.filter((r) => {
        const tags: string[] = r.institution_tags || [];
        return tags.includes(tag) || hasTagLike(r, [tag]);
      });
    }

    // Unknown rental amounts remain discoverable when no budget is selected,
    // but cannot be sold as matching R1,500 or an NSFAS rent cap.
    const budgetActive = filters.priceMin > 0 || filters.priceMax < 10000;
    if (budgetActive) {
      filtered = filtered.filter((r) => {
        const monthly = publishedMonthlyPrice(r);
        return monthly > 0 && monthly >= filters.priceMin && monthly <= filters.priceMax;
      });
    }

    // Distance
    if (filters.distanceMax < 20) {
      filtered = filtered.filter(
        (r) => { const dist = reportedCampusDistanceKm(r.distance_from_campus); return dist !== null && dist <= filters.distanceMax; }
      );
    }

    // Room types
    if (filters.roomTypes.length > 0) {
      filtered = filtered.filter((r) => {
        const resRoomTypes = (r.room_types || [r.room_type]).filter(Boolean);
        return filters.roomTypes.some((rt) =>
          resRoomTypes.some(
            (rrt: string) =>
              rrt.toLowerCase().includes(rt.toLowerCase()) ||
              rt.toLowerCase().includes(rrt.toLowerCase())
          )
        );
      });
    }

    // Section category
    if (filters.sectionCategory !== "all") {
      filtered = filtered.filter(
        (r) =>
          r.section_category === filters.sectionCategory
      );
    }

    // NSFAS
    if (filters.nsfasOnly) {
      filtered = filtered.filter((r) => r.accepts_nsfas === true);
    }
    if (filters.tutOnly)       filtered = filtered.filter((r) => r.is_tut_accredited === true);
    if (filters.singlesOnly)   filtered = filtered.filter((r) => (Number(r.singles_available) || 0) > 0 || r.room_types?.some((t: string) => t.toLowerCase().includes("single")));
    if (filters.furnishedOnly) filtered = filtered.filter((r) => r.is_furnished === true);
    if (filters.wifiOnly)      filtered = filtered.filter((r) => r.has_wifi === true);
    if (filters.parkingOnly)   filtered = filtered.filter((r) => r.has_parking === true);

    // Availability
    if (filters.availability === "available") {
      filtered = filtered.filter((r) => (r.available_spots || 0) > 0);
    } else if (filters.availability === "few_spots") {
      filtered = filtered.filter(
        (r) => (r.available_spots || 0) > 0 && (r.available_spots || 0) <= 5
      );
    }

    // Amenities
    if (filters.amenities.length > 0) {
      filtered = filtered.filter((r) =>
        filters.amenities.every((a) =>
          r.amenities?.some(
            (ra: string) => ra.toLowerCase() === a.toLowerCase()
          )
        )
      );
    }

    // Sort
    const withScores = filtered.map((r) => ({
      ...r,
      _matchScore: calculateMatchScore(r, filters),
    }));

    switch (filters.sortBy) {
      case "price-asc":
        withScores.sort((a, b) => (publishedMonthlyPrice(a) || Number.POSITIVE_INFINITY) - (publishedMonthlyPrice(b) || Number.POSITIVE_INFINITY));
        break;
      case "price-desc":
        withScores.sort((a, b) => (publishedMonthlyPrice(b) ? publishedMonthlyPrice(b) : Number.NEGATIVE_INFINITY) - (publishedMonthlyPrice(a) ? publishedMonthlyPrice(a) : Number.NEGATIVE_INFINITY));
        break;
      case "distance":
        withScores.sort(
          (a, b) =>
            (reportedCampusDistanceKm(a.distance_from_campus) ?? 999) -
            (reportedCampusDistanceKm(b.distance_from_campus) ?? 999)
        );
        break;
      case "recent":
        withScores.sort((a,b)=>new Date(b.updated_at||0).getTime()-new Date(a.updated_at||0).getTime());
        break;
      case "availability":
        withScores.sort(
          (a, b) => (b.available_spots || 0) - (a.available_spots || 0)
        );
        break;
      case "match":
      default:
        withScores.sort((a, b) => b._matchScore - a._matchScore);
        break;
    }

    return withScores;
  }, [residences, filters]);

  // Demand telemetry is debounced and de-duplicated. It captures intent, not PII,
  // and complements the existing residence-level ResMap interaction events.
  useEffect(() => {
    const payload = {
      surface: "find_my_res",
      path: typeof window === "undefined" ? "/find" : window.location.pathname,
      campus: filters.campus !== "all" ? filters.campus : null,
      city:filters.city!=="all"?filters.city:null,
      search_query: filters.searchQuery || null,
      price_min: filters.priceMin,
      price_max: filters.priceMax,
      distance_max: filters.distanceMax,
      room_types: filters.roomTypes,
      amenities: filters.amenities,
      funding_type: filters.nsfasOnly ? "nsfas" : filters.privatePayingOnly ? "private" : null,
      audience: filters.audience !== "all" ? filters.audience : null,
      institution_tag: filters.institutionTag || null,
      result_count: filteredResidences.length,
      sort_by: filters.sortBy,
      category: filters.category,
      availability: filters.availability,
      nsfas_only: filters.nsfasOnly,
      tut_only: filters.tutOnly,
      furnished_only: filters.furnishedOnly,
      wifi_only: filters.wifiOnly,
      parking_only: filters.parkingOnly,
    };
    const signature = JSON.stringify(payload);
    if (signature === lastDemandSignature.current) return;
    const timer = window.setTimeout(() => {
      lastDemandSignature.current = signature;
      void captureLunaDemandEvent("residence_search", payload);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [filters, filteredResidences.length]);

  /**
   * Closest matches when the budget filter empties the list: same criteria,
   * budget ignored, cheapest first. Always labelled clearly in the UI.
   */
  const closestResidences = useMemo(() => {
    if (filteredResidences.length > 0) return [];
    if (filters.priceMax >= 10000 && filters.priceMin <= 0) return [];
    const relaxed = { ...filters, priceMin: 0, priceMax: 10000 };
    return residences
      .filter((r) => !isMockResidence(r)&&r.is_visible!==false)
      .filter((r)=>(filters.city==="all"||String(r.canonical_city||r.city||"").toLowerCase()===filters.city.toLowerCase()))
      .filter((r) => (filters.campus === "all" ? true : residenceMatchesCampus(r, filters.campus, filters.institutionType)))
      .filter((r) => {
        if (relaxed.audience === "university") return acceptsUniversity(r);
        if (relaxed.audience === "tvet") return r.accepts_tvet === true || hasTagLike(r, ["tvet"]);
        if (relaxed.audience === "private") return r.accepts_private === true;
        return true;
      })
      .filter((r) => (filters.nsfasOnly ? r.accepts_nsfas === true : true))
      .filter((r) => publicPrivateMonthlyRent(r) !== null)
      .sort((a, b) => (publishedMonthlyPrice(a) || Number.POSITIVE_INFINITY) - (publishedMonthlyPrice(b) || Number.POSITIVE_INFINITY))
      .slice(0, 6);
  }, [residences, filters, filteredResidences]);

  const relaxBudget = useCallback(() => {
    setFilters((prev) => ({ ...prev, priceMin: 0, priceMax: 10000 }));
  }, []);

  return {
    filters,
    cityOptions,
    updateFilter,
    resetFilters,
    filteredResidences,
    closestResidences,
    relaxBudget,
    activeFilterCount,
    hasActiveFilters,
  };
}
