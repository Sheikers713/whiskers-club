-- Коты Барича: Whiskers Club их не курирует и не пристраивает. Из историй
-- убираются фразы про поиск дома и «ждёт свою семью», на трёх языках.
-- Меняется только текст, если он ещё такой, как его завела миграция; правки
-- из админки не трогаются. Повторный запуск ничего не меняет.
-- Запуск: docker compose ... exec -T db psql -U whiskers -d whiskers -v ON_ERROR_STOP=1 < этот файл
BEGIN;
CREATE TEMP TABLE fix (slug text, old text, new text);
INSERT INTO fix VALUES
 ('barich-tigr', ' Сейчас его осматривает ветеринар, а мы готовим его к поиску дома.', ' Сейчас его осматривает ветеринар.'),
 ('barich-tigr', ' He is now being checked by a vet, and we are getting him ready to look for a home.', ' He is now being checked by a vet.'),
 ('barich-tigr', ' Sada ga pregleda veterinar, a mi ga pripremamo za traženje doma.', ' Sada ga pregleda veterinar.'),
 ('barich-persik', ' Сейчас он живёт на передержке и ждёт свою семью.', ' Сейчас он живёт на передержке.'),
 ('barich-persik', ' He lives in a foster home and is waiting for his family.', ' He lives in a foster home.'),
 ('barich-persik', ' Živi u privremenom domu i čeka svoju porodicu.', ' Živi u privremenom domu.'),
 ('barich-kapuchino', ' Сейчас он живёт на передержке и ждёт свою семью.', ' Сейчас он живёт на передержке.'),
 ('barich-kapuchino', ' He now lives in a foster home and is waiting for his family.', ' He now lives in a foster home.'),
 ('barich-kapuchino', ' Sada živi u privremenom domu i čeka svoju porodicu.', ' Sada živi u privremenom domu.');
DO $$
DECLARE r record; n int;
BEGIN
  FOR r IN SELECT * FROM fix LOOP
    UPDATE "Cat" SET story = replace(story::text, r.old, r.new)::jsonb, "updatedAt" = now()
    WHERE slug = r.slug AND strpos(story::text, r.old) > 0;
    GET DIAGNOSTICS n = ROW_COUNT;
    RAISE NOTICE '% «%»: %', r.slug, trim(r.new), CASE WHEN n = 1 THEN 'исправлено' ELSE 'уже без этой фразы' END;
  END LOOP;
END $$;
-- Проверка: ни в одной истории котов Барича не осталось поиска дома.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "Cat" WHERE slug LIKE 'barich-%' AND (story::text ~* 'поиску дома|свою семью|look for a home|for his family|traženje doma|svoju porodicu'))
  THEN RAISE EXCEPTION 'в историях котов Барича ещё есть фразы про поиск дома: проверьте их в админке'; END IF;
END $$;
COMMIT;
