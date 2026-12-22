-- New cat status «На передержке» (in foster care), shown right after
-- «На лечении». Foster cats are still looking for a home, so the status is in
-- the ACTIVE group and the «Ищут дом» and «Передержка» catalog filters include it.
--
-- Safe on any database: nothing changes when the status already exists
-- (for example, if an admin created it by hand).

UPDATE "CatStatus" SET "sortOrder" = "sortOrder" + 1
WHERE "sortOrder" >= 2
  AND NOT EXISTS (SELECT 1 FROM "CatStatus" WHERE "key" = 'foster');

INSERT INTO "CatStatus" ("id", "key", "label", "color", "sortOrder", "isPublic", "group", "priority")
VALUES (gen_random_uuid(), 'foster',
        '{"ru":"На передержке","en":"In foster care","sr":"U privremenom domu"}'::jsonb,
        '#7a93a8', 2, true, 'ACTIVE', 25)
ON CONFLICT ("key") DO NOTHING;

UPDATE "CatalogFilter" SET "statusKeys" = array_append("statusKeys", 'foster')
WHERE "key" = 'looking'
  AND cardinality("statusKeys") > 0
  AND NOT ('foster' = ANY("statusKeys"));

-- The «Передержка» filter shows cats with the new status as well as cats with
-- the existing «На передержке» flag (status OR flag, see filterWhere).
UPDATE "CatalogFilter" SET "statusKeys" = ARRAY['foster']
WHERE "key" = 'foster'
  AND cardinality("statusKeys") = 0
  AND 'foster' = ANY("flagKeys");
