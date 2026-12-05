-- "Looking for a home" used to require the looking_for_home flag, which no cat
-- has, so the filter was always empty. It now shows every cat that is ready
-- for adoption or in treatment.
UPDATE "CatalogFilter"
SET "statusGroups" = ARRAY['ACTIVE']::"StatusGroup"[],
    "statusKeys" = ARRAY['ready', 'treatment'],
    "flagKeys" = ARRAY[]::TEXT[],
    "requireActiveCampaign" = false
WHERE "key" = 'looking';

-- Simpler filter row: "Need help" is hidden (it can be turned back on in
-- admin, Taxonomies).
UPDATE "CatalogFilter" SET "isEnabled" = false WHERE "key" = 'fundraising';
