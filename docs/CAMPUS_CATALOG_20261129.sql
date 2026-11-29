WITH catalog(institution_slug,name,slug,city,source,aliases) AS (VALUES
('tshwane-south-tvet-college','Atteridgeville Campus','atteridgeville-campus','Pretoria','https://tsc.edu.za/','["TSC Atteridgeville","Atteridgeville"]'),
('tshwane-south-tvet-college','Pretoria West Campus','pretoria-west-campus','Pretoria','https://tsc.edu.za/','["TSC Pretoria West","Pretoria West"]'),
('tshwane-south-tvet-college','Centurion Campus','centurion-campus','Centurion','https://tsc.edu.za/','["TSC Centurion"]'),
('tshwane-south-tvet-college','Odi Campus','odi-campus','Odi','https://tsc.edu.za/','["TSC Odi"]'),
('tshwane-north-tvet-college','Pretoria Campus','pretoria-campus','Pretoria','https://tnc.edu.za/campuses','["TNC Arcadia","TNC Pretoria","Arcadia","Pretoria CBD"]'),
('tshwane-north-tvet-college','Mamelodi Campus','mamelodi-campus','Pretoria','https://tnc.edu.za/campuses','["TNC Mamelodi"]'),
('tshwane-north-tvet-college','Rosslyn Campus','rosslyn-campus','Pretoria','https://tnc.edu.za/campuses','["TNC Rosslyn"]'),
('tshwane-north-tvet-college','Soshanguve North Campus','soshanguve-north-campus','Soshanguve','https://tnc.edu.za/campuses','["TNC Soshanguve North","Sosh North"]'),
('tshwane-north-tvet-college','Soshanguve South Campus','soshanguve-south-campus','Soshanguve','https://tnc.edu.za/campuses','["TNC Soshanguve South","Sosh South"]'),
('tshwane-north-tvet-college','Temba Campus','temba-campus','Temba','https://tnc.edu.za/campuses','["TNC Temba"]'),
('university-of-pretoria','Hatfield Campus','hatfield-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Hatfield"]'),
('university-of-pretoria','Hillcrest Campus','hillcrest-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Hillcrest"]'),
('university-of-pretoria','Groenkloof Campus','groenkloof-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Groenkloof"]'),
('university-of-pretoria','Prinshof Campus','prinshof-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Prinshof"]'),
('university-of-pretoria','Mamelodi Campus','mamelodi-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Mamelodi"]'),
('university-of-pretoria','Onderstepoort Campus','onderstepoort-campus','Pretoria','https://www.up.ac.za/campuses-maps-directions','["UP Onderstepoort"]'),
('university-of-pretoria','Gordon Institute of Business Science (GIBS)','gibs','Johannesburg','https://www.up.ac.za/campuses-maps-directions','["UP GIBS","Illovo"]'))
INSERT INTO public.institution_campuses(institution_id,name,slug,province,city,is_active,metadata)
SELECT i.id,c.name,c.slug,'Gauteng',c.city,true,jsonb_build_object('source_url',c.source,'search_aliases',c.aliases::jsonb,'catalog_only',true)
FROM catalog c JOIN public.institutions i ON i.slug=c.institution_slug
ON CONFLICT (institution_id,name) DO NOTHING RETURNING name,slug;