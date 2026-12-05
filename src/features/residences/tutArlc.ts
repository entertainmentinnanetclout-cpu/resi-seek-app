// Source: TUT Student Accommodation, first-year 2026 table (matches supplied screenshot).
// University-managed and leased accommodation are not private marketplace listings.
export const TUT_ACCOMMODATION_URL = "https://www.tut.ac.za/accommodation-/student-accommodation/";
export const TUT_ITS_URL = "https://ienabler.tut.ac.za/pls/prodi41/w99pkg.mi_login";
export const TUT_CAMPUS_RESIDENCES = [
 { campus: "Pretoria", female: ["Astra","Denise","Minjonet","Polonaise","Everest Towers","Fatima Towers","Himalaya Towers","Muzinda","Madeira Isles"], male: ["Lezard","Magalies","Monitor","Everest Towers","Fatima Towers","Himalaya Towers","Muzinda","Madeira Isles"] },
 { campus: "Soshanguve", female: ["Sosh1","Sosh3","Sosh5","TCE1","TCE2","CCT","Telkom","Little Manhattan"], male: ["Sosh2","Sosh4","Sosh5","TCE1","TCE2","Telkom","Little Manhattan"] },
 { campus: "Ga-Rankuwa", female: ["Gaetsho","Inkululeko","Little Manhattan"], male: ["Legae","Inkululeko","Little Manhattan"] },
 { campus: "Arts and Arcadia", female: ["Heidehof"], male: ["Monitor"] },
 { campus: "eMalahleni", female: ["eMalahleni Residence","Corridor Hill","Khayalethu"], male: ["eMalahleni Residence","Corridor Hill","Khayalethu"] },
 { campus: "Mbombela", female: ["Mebala"], male: ["Mebala"] },
 { campus: "Polokwane", female: ["Kilimanjaro","Bendor"], male: ["Kilimanjaro","Bendor"] },
] as const;
