-- Additive install, only after preview approval. Uses existing admin+MFA checked
-- rk_visual_save_page, revision and audit system. No private settings or AI prompts.
insert into public.rk_visual_page_sections(page_key,section_key,title,position,required,editable_copy,headline,subtitle)
values
('findmyres','city-gems','City Gems',55,false,true,'City Gems','Explore accommodation in cities and areas with published ResKonnect listings.'),
('findmyres','khanyisa','Khanyisa AI · inline conversation',81,false,true,'Find your next spot.','Tell me your campus, budget or room preferences. I''ll search more published accommodation, even beyond the listings above.'),
('findmyres','khanyisa-composer','Khanyisa · message composer',82,true,true,'Ask Khanyisa AI for accommodation…','Accommodation search'),
('findmyres','khanyisa-prompts','Khanyisa · suggestion chips (one per line)',83,false,true,'Try a search',E'Single rooms under R3,500\nNSFAS rooms near TUT Pretoria West\nFirst-year accommodation near TUT Soshanguve South\nRooms with Wi-Fi and laundry'),
('findmyres','khanyisa-travel','Khanyisa · campus travel tool',84,false,true,'Campus for travel estimates','Check driving, walking and cycling routes using Geoapify.'),
('findmyres','khanyisa-map','Khanyisa · map and 3D tool',85,false,true,'Map & 3D explorer','Explore published accommodation on the map.'),
('findmyres','khanyisa-actions','Khanyisa · copy results',86,false,true,'Copy results',''),
('findmyres','khanyisa-thinking','Khanyisa · loading and empty results',87,true,true,'Searching accommodation…','I couldn''t find a published listing matching all those criteria. Try changing the budget, campus or room preferences.')
on conflict(page_key,section_key) do nothing;
