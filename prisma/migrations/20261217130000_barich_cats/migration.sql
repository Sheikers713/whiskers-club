-- «Коты Барича»: cats rescued from Barič after the explosions at the Prva
-- iskra plant on 12 December 2026.
--
-- 1. A public flag `barich`: the "Barič cats" badge on cards and the list on
--    the /barich page.
-- 2. A catalog filter for it on /cats.
-- 3. The first six cats, published, without photos yet
--    (photos are uploaded in the admin or through the bot).
--
-- Safe on any database: rows that already exist are left alone, and cats are
-- only created when their status exists (on a brand-new database the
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

CREATE TEMP TABLE barich_cats (slug text, ord int, name jsonb, summary jsonb, story jsonb, health jsonb, special boolean, "character" jsonb, sex text, status text);

INSERT INTO barich_cats VALUES
('barich-tigr', 1,
 '{"ru":"Барич Тигр","en":"Barič Tiger","sr":"Barič Tigar"}',
 '{"ru": "Первый кот, которого мы спасли в Бариче. Очаровательный, с испуганными глазами и чёрной подводкой, как у дамы из 20-х.", "en": "The first cat we rescued in Barič. Charming, with frightened eyes and black eyeliner like a lady from the 1920s.", "sr": "Prvi mačak koga smo spasli u Bariču. Šarmantan, uplašenih očiju i sa crnim ajlajnerom kao dama iz dvadesetih."}',
 '{"ru": "12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nТигр — первый кот, которого мы спасли в Бариче. Мы пытались поймать в ловушку другого кота и вдруг услышали мяуканье. Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.", "en": "On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nTiger is the first cat we rescued in Barič. We were trying to catch another cat with a trap when we suddenly heard meowing. He is now being checked by a vet, and we are getting him ready to look for a home.", "sr": "12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nTigar je prvi mačak koga smo spasli u Bariču. Pokušavali smo da uhvatimo drugog mačka u klopku kada smo odjednom čuli mjaukanje. Sada ga pregleda veterinar, a mi ga pripremamo za traženje doma."}',
 '{}', false, '{"ru": "Очаровательный кот с испуганными глазами и чёрной подводкой, как у дамы из 20-х годов.", "en": "A charming cat with frightened eyes and black eyeliner, like a lady from the 1920s.", "sr": "Šarmantan mačak uplašenih očiju, sa crnim ajlajnerom kao dama iz dvadesetih godina."}', 'MALE', 'treatment'),
('barich-persik', 2,
 '{"ru":"Барич Персик","en":"Barič Peach","sr":"Barič Persik"}',
 '{"ru":"Спасён из Барича после взрывов на заводе. Сейчас в безопасности.","en":"Rescued from Barič after the factory explosions. Safe now.","sr":"Spasen iz Barića posle eksplozija u fabrici. Sada je na sigurnom."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nПерсика мы забрали из Барича вместе с Тигром. Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nWe took Peach out of Barič together with Tiger. He is now being checked by a vet, and we are getting him ready to look for a home.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nPersika smo izveli iz Barića zajedno sa Tigrom. Sada ga pregleda veterinar, a mi ga pripremamo za traženje doma."}',
 '{}', false, '{}', 'UNKNOWN', 'treatment'),
('barich-garfild', 3,
 '{"ru":"Барич Гарфилд","en":"Barič Garfield","sr":"Barič Garfild"}',
 '{"ru": "Огромный рыжий кот, чуть больше 6 кг. Ласковый, но уличный. Лечится от гнойной инфекции глаз.", "en": "A huge ginger cat, just over 6 kg. Affectionate, but a street cat. Being treated for a purulent eye infection.", "sr": "Ogroman riđi mačak, nešto više od 6 kg. Mazan, ali ulični. Leči se od gnojne infekcije očiju."}',
 '{"ru": "12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nГарфилд — огромный рыжий кот весом чуть больше 6 килограммов. Мы нашли его с гнойной инфекцией глаз. Сейчас он в тепле и проходит курс лечения.", "en": "On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nGarfield is a huge ginger cat weighing just over 6 kg. We found him with a purulent eye infection. Now he is warm and on a course of treatment.", "sr": "12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nGarfild je ogroman riđi mačak težak nešto više od 6 kilograma. Našli smo ga sa gnojnom infekcijom očiju. Sada je na toplom i na terapiji."}',
 '{"ru": "Гнойная инфекция глаз, воспаление дёсен и пазух. Проходит курс лечения, пока ветеринары выясняют подробности.", "en": "Purulent infection of the eyes, inflamed gums and sinuses. He is on a course of treatment while the vets work out the details.", "sr": "Gnojna infekcija očiju, upaljene desni i sinusi. Na terapiji je dok veterinari ne utvrde detalje."}', false, '{"ru": "Довольно ласковый, но всё-таки уличный кот. Не любит закрытых пространств и не терпит неуважения к себе: с ним нужно спокойно и на равных.", "en": "Quite affectionate, but still a street cat. He can''t stand closed spaces or being disrespected: treat him calmly and as an equal.", "sr": "Prilično mazan, ali ipak ulični mačak. Ne podnosi zatvorene prostore ni nepoštovanje: sa njim treba mirno i kao sa ravnim."}', 'MALE', 'treatment'),
('barich-boec', 4,
 '{"ru":"Барич Боец","en":"Barič Fighter","sr":"Barič Borac"}',
 '{"ru":"Сопротивлялся изо всех сил и прокусил руку волонтёру. Его можно понять.","en":"Fought back with everything he had and bit through a volunteer''s hand. We understand him.","sr":"Opirao se svom snagom i ugrizao volontera za ruku. Razumemo ga."}',
 '{"ru":"12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nБоец не дал себя спасти просто так: оказал активное сопротивление и прокусил руку волонтёру. Это напуганный кот, переживший взрывы. Сейчас он в безопасности, и мы даём ему время успокоиться.","en":"On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nFighter did not let us rescue him easily: he resisted hard and bit through a volunteer''s hand. He is a frightened cat who lived through the explosions. Now he is safe, and we are giving him time to calm down.","sr":"12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nBorac nije dao da ga spasemo tek tako: snažno se opirao i ugrizao volontera za ruku. To je uplašen mačak koji je preživeo eksplozije. Sada je na sigurnom, a mi mu dajemo vremena da se smiri."}',
 '{}', false, '{}', 'UNKNOWN', 'treatment'),
('barich-kapuchino', 5,
 '{"ru": "Барич Капучино", "en": "Barič Cappuccino", "sr": "Barič Kapućino"}',
 '{"ru": "Очень ласковый, почти домашний кот из Барича. Сам залез в переноску. Сейчас на передержке.", "en": "A very affectionate, almost house-trained cat from Barič. Climbed into the carrier by himself. Now in foster care.", "sr": "Veoma mazan, skoro kućni mačak iz Barića. Sam je ušao u transporter. Sada je u privremenom domu."}',
 '{"ru": "12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nКапучино даже не пришлось ловить: он, считай, сам залез в переноску. Анализы крови у него почти идеальные. Сейчас он живёт на передержке и ждёт свою семью.", "en": "On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nWe did not even have to catch Cappuccino: he practically climbed into the carrier himself. His blood tests are almost perfect. He now lives in a foster home and is waiting for his family.", "sr": "12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nKapućina nismo ni morali da hvatamo: praktično je sam ušao u transporter. Analize krvi su mu skoro savršene. Sada živi u privremenom domu i čeka svoju porodicu."}',
 '{"ru": "Анализы крови в норме. Были блохи, обрабатываем.", "en": "Blood tests are normal. He had fleas, which we are treating.", "sr": "Analize krvi su u redu. Imao je buve, tretiramo ih."}', false, '{"ru": "Очень ласковый, практически домашний кот.", "en": "Very affectionate, practically a house cat.", "sr": "Veoma mazan, praktično kućni mačak."}', 'MALE', 'ready'),
('barich-zhuti', 6,
 '{"ru": "Барич Жути", "en": "Barič Žuti", "sr": "Barič Žuti"}',
 '{"ru": "Рыжий кот с классным полосатым хвостом, 4,3 кг. Похож на домашнего. Ждём результатов анализов.", "en": "A ginger cat with a great striped tail, 4.3 kg. Looks like a house cat. Waiting for test results.", "sr": "Riđi mačak sa sjajnim prugastim repom, 4,3 kg. Liči na kućnog mačka. Čekamo rezultate analiza."}',
 '{"ru": "12 декабря 2026 года на заводе «Прва искра» в Бариче прогремели взрывы. Жителей эвакуировали, а многие кошки остались одни во дворах повреждённых домов.\n\nЖути — рыжий кот весом 4,3 килограмма с классным полосатым хвостом. Судя по всему, он кастрирован и похож на домашнего. Сейчас он у нас, и мы ждём результатов анализов.", "en": "On 12 December 2026 explosions tore through the Prva iskra factory in Barič. Residents were evacuated, and many cats were left alone in the yards of damaged homes.\n\nŽuti is a ginger cat weighing 4.3 kg with a great striped tail. He seems to be neutered and looks like a house cat. He is with us now, and we are waiting for his test results.", "sr": "12. decembra 2026. godine u fabrici „Prva iskra“ u Bariču odjeknule su eksplozije. Meštani su evakuisani, a mnoge mačke su ostale same u dvorištima oštećenih kuća.\n\nŽuti je riđi mačak težak 4,3 kilograma, sa sjajnim prugastim repom. Izgleda da je kastriran i liči na kućnog mačka. Sada je kod nas i čekamo rezultate analiza."}',
 '{"ru": "Анализы крови удовлетворительные, лейкоциты понижены. Ждём тестов на FIV и FeLV. Судя по всему, кастрирован.", "en": "Blood tests are satisfactory, with a low white blood cell count. Waiting for FIV and FeLV tests. Seems to be neutered.", "sr": "Analize krvi su zadovoljavajuće, leukociti su sniženi. Čekamo testove na FIV i FeLV. Izgleda da je kastriran."}', false, '{}', 'MALE', 'treatment');

INSERT INTO "Cat" ("id", "slug", "name", "summary", "story", "health", "character", "sex", "originalLocale", "autoTranslated",
                   "statusId", "state", "publishedAt", "intakeDate", "createdAt", "updatedAt")
SELECT gen_random_uuid(), b.slug, b.name, b.summary, b.story, b.health, b."character", b.sex::"Sex", 'ru',
       -- English and Serbian follow the Russian text when an admin edits it.
       ARRAY['summary.en', 'summary.sr', 'story.en', 'story.sr']
         || CASE WHEN b.health <> '{}'::jsonb THEN ARRAY['health.en', 'health.sr'] ELSE ARRAY[]::TEXT[] END
         || CASE WHEN b."character" <> '{}'::jsonb THEN ARRAY['character.en', 'character.sr'] ELSE ARRAY[]::TEXT[] END,
       s."id", 'PUBLISHED',
       -- Tiger first, Žuti last among the six in the "newest first" order.
       now() - (b.ord || ' seconds')::interval, '2026-12-17', now(), now()
FROM barich_cats b
JOIN "CatStatus" s ON s."key" = b.status
ORDER BY b.ord
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "CatFlagOnCat" ("catId", "flagId")
SELECT c."id", f."id"
FROM "Cat" c
JOIN barich_cats b ON b.slug = c."slug"
JOIN "CatFlag" f ON f."key" = 'barich'
ON CONFLICT DO NOTHING;

-- Žuti waits for his FIV and FeLV results.
UPDATE "Cat" SET "fiv" = 'PENDING', "felv" = 'PENDING'
WHERE "slug" = 'barich-zhuti' AND "fiv" = 'NOT_TESTED' AND "felv" = 'NOT_TESTED';

-- Cappuccino already lives in a foster home.
INSERT INTO "CatFlagOnCat" ("catId", "flagId")
SELECT c."id", f."id" FROM "Cat" c JOIN "CatFlag" f ON f."key" = 'foster'
WHERE c."slug" = 'barich-kapuchino'
ON CONFLICT DO NOTHING;

DROP TABLE barich_cats;
