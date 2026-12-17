-- «Коты Барича»: cats rescued from Barič after the explosions at the Prva
-- iskra plant on 12 December 2026.
--
-- 1. A public flag `barich`: the "Barič cats" badge on cards and the list on
--    the /barich page.
-- 2. A catalog filter for it on /cats.
-- 3. The first five cats, published, "In treatment", without photos yet.
--
-- Safe on any database: rows that already exist are left alone, and cats are
-- only created when the "treatment" status exists (on a brand-new database the
-- seed runs after migrations, so they are simply skipped there).

INSERT INTO "CatFlag" ("id", "key", "label", "sortOrder", "isPublic")
VALUES (gen_random_uuid(), 'barich',
        '{"ru":"Коты Барича","en":"Barič cats","sr":"Mačke iz Barića"}'::jsonb, 3, true)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "CatalogFilter" ("id", "key", "label", "sortOrder", "isEnabled", "statusGroups", "statusKeys", "flagKeys", "requireActiveCampaign")
VALUES (gen_random_uuid(), 'barich',
        '{"ru":"Коты Барича","en":"Barič cats","sr":"Mačke iz Barića"}'::jsonb, 6, true,
        ARRAY['ACTIVE', 'ADOPTED']::"StatusGroup"[], ARRAY[]::TEXT[], ARRAY['barich'], false)
ON CONFLICT ("key") DO NOTHING;

CREATE TEMP TABLE barich_cats (slug text, ord int, name jsonb, summary jsonb, story jsonb, health jsonb, special boolean);

INSERT INTO barich_cats VALUES
('barich-tigr', 1,
 '{"ru":"Барич Тигр","en":"Barič Tiger","sr":"Barič Tigar"}',
 '{"ru":"Один из первых котов, которых мы забрали из Барича после взрывов на заводе.","en":"One of the first cats we took out of Barič after the explosions at the factory.","sr":"Jedan od prvih mačaka koje smo izveli iz Barića posle eksplozija u fabrici."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nТигра мы забрали оттуда одним из первых. Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nTiger was one of the first cats we took out. He is now being checked by a vet, and we are getting him ready to look for a home.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nTigra smo izveli među prvima. Sada ga pregleda veterinar, a mi ga pripremamo za traženje doma."}',
 '{}', false),
('barich-persik', 2,
 '{"ru":"Барич Персик","en":"Barič Peach","sr":"Barič Persik"}',
 '{"ru":"Спасён из Барича после взрывов на заводе. Сейчас в безопасности.","en":"Rescued from Barič after the factory explosions. Safe now.","sr":"Spasen iz Barića posle eksplozija u fabrici. Sada je na sigurnom."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nПерсика мы забрали из Барича вместе с Тигром. Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nWe took Peach out of Barič together with Tiger. He is now being checked by a vet, and we are getting him ready to look for a home.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nPersika smo izveli iz Barića zajedno sa Tigrom. Sada ga pregleda veterinar, a mi ga pripremamo za traženje doma."}',
 '{}', false),
('barich-garfild', 3,
 '{"ru":"Барич Гарфилд","en":"Barič Garfield","sr":"Barič Garfild"}',
 '{"ru":"Спасён из Барича с гнойной инфекцией глаз, сейчас лечится.","en":"Rescued from Barič with a purulent eye infection, now in treatment.","sr":"Spasen iz Barića sa gnojnom infekcijom očiju, sada se leči."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nГарфилда мы нашли с гнойной инфекцией глаз: без лечения он мог потерять зрение. Теперь он в тепле и лечится.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nWe found Garfield with a purulent eye infection: without treatment he could have lost his sight. Now he is warm and being treated.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nGarfilda smo našli sa gnojnom infekcijom očiju: bez lečenja mogao je da izgubi vid. Sada je na toplom i leči se."}',
 '{"ru":"Гнойная инфекция глаз, лечится.","en":"Purulent eye infection, in treatment.","sr":"Gnojna infekcija očiju, leči se."}', false),
('barich-boec', 4,
 '{"ru":"Барич Боец","en":"Barič Fighter","sr":"Barič Borac"}',
 '{"ru":"Сопротивлялся изо всех сил и прокусил руку волонтёру. Его можно понять.","en":"Fought back with everything he had and bit through a volunteer''s hand. We understand him.","sr":"Opirao se svom snagom i ugrizao volontera za ruku. Razumemo ga."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nБоец не дал себя спасти просто так: оказал активное сопротивление и прокусил руку волонтёру. Это напуганный кот, переживший взрывы. Сейчас он в безопасности, и мы даём ему время успокоиться.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nFighter did not let us rescue him easily: he resisted hard and bit through a volunteer''s hand. He is a frightened cat who lived through the explosions. Now he is safe, and we are giving him time to calm down.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nBorac nije dao da ga spasemo tek tako: snažno se opirao i ugrizao volontera za ruku. To je uplašen mačak koji je preživeo eksplozije. Sada je na sigurnom, a mi mu dajemo vremena da se smiri."}',
 '{}', false),
('barich-dymok', 5,
 '{"ru":"Барич Дымок","en":"Barič Smoky","sr":"Barič Dimko"}',
 '{"ru":"Светло-бежевый кот из Барича, спасён после взрывов на заводе.","en":"A light beige cat from Barič, rescued after the factory explosions.","sr":"Svetlobež mačak iz Barića, spasen posle eksplozija u fabrici."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nДымок, светло-бежевый кот, теперь с нами. Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nSmoky, a light beige cat, is with us now. He is being checked by a vet, and we are getting him ready to look for a home.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nDimko, svetlobež mačak, sada je kod nas. Pregleda ga veterinar, a mi ga pripremamo za traženje doma."}',
 '{}', false);

INSERT INTO "Cat" ("id", "slug", "name", "summary", "story", "health", "originalLocale", "autoTranslated",
                   "statusId", "state", "publishedAt", "intakeDate", "createdAt", "updatedAt")
SELECT gen_random_uuid(), b.slug, b.name, b.summary, b.story, b.health, 'ru',
       -- English and Serbian follow the Russian text when an admin edits it.
       ARRAY['summary.en', 'summary.sr', 'story.en', 'story.sr']
         || CASE WHEN b.health <> '{}'::jsonb THEN ARRAY['health.en', 'health.sr'] ELSE ARRAY[]::TEXT[] END,
       s."id", 'PUBLISHED',
       -- Tiger first, Smoky last among the five in the "newest first" order.
       now() - (b.ord || ' seconds')::interval, '2026-12-17', now(), now()
FROM barich_cats b
JOIN "CatStatus" s ON s."key" = 'treatment'
ORDER BY b.ord
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "CatFlagOnCat" ("catId", "flagId")
SELECT c."id", f."id"
FROM "Cat" c
JOIN barich_cats b ON b.slug = c."slug"
JOIN "CatFlag" f ON f."key" = 'barich'
ON CONFLICT DO NOTHING;

DROP TABLE barich_cats;
