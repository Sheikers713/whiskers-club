# Whiskers Club

Сайт волонтёрского проекта помощи кошкам в Белграде: каталог котов, сборы, формы заявок, финансовый отчёт и админка.

Стек: Next.js 16 (App Router), PostgreSQL 16, Prisma, Tailwind CSS 4. Всё запускается в Docker Compose: сейчас на Mac M1 в офисе, позже тот же набор переедет на облачный сервер без изменений в коде.

## Что внутри

| Сервис | Зачем |
| --- | --- |
| `db` | PostgreSQL, данные в томе `pgdata` |
| `migrate` | При каждом запуске применяет миграции и начальные справочники, потом завершается |
| `app` | Сайт и админка, загруженные файлы в томе `uploads` |
| `tunnel` | Cloudflare Tunnel: сайт доступен из интернета без открытых портов на роутере |
| `backup` | Каждую ночь шифрованный бэкап базы и файлов во внешнее хранилище |
| `restore` | Запускается только вручную, восстанавливает из бэкапа |

Публичная часть: `/ru`, `/en`, `/sr`. Админка: `/admin`. Проверка живости: `/api/health`.

## Первый запуск на Mac

1. Установите [Docker Desktop](https://www.docker.com/products/docker-desktop/) для Apple Silicon.
2. Склонируйте репозиторий и создайте файл настроек:
   ```bash
   git clone git@github.com:<владелец>/whiskers-club.git && cd whiskers-club
   cp .env.example .env.production
   ```
3. Заполните `.env.production` (что значит каждое поле, описано ниже и в самом файле).
4. В Cloudflare Zero Trust создайте туннель (Networks → Tunnels → Create, тип Cloudflared), скопируйте токен в `CLOUDFLARE_TUNNEL_TOKEN` и добавьте Public Hostname: `whiskers.guitarcustom.shop` → `HTTP` → `app:3000`. Для этого домен `guitarcustom.shop` должен обслуживаться DNS Cloudflare.
5. Запустите:
   ```bash
   docker compose --env-file .env.production -p whiskers up -d --build
   ```
6. Откройте `https://whiskers.guitarcustom.shop/admin` и войдите как `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Остальных админов приглашайте из раздела «Пользователи».

### Staging

Тот же файл, другой проект и другие настройки. У staging своя база, свои файлы, свой туннель и свой каталог бэкапов.

```bash
cp .env.example .env.staging   # APP_URL=https://whiskers-staging.guitarcustom.shop, APP_PORT=3001,
                               # свой POSTGRES_PASSWORD, свой туннель, RESTIC_REPOSITORY=.../staging,
                               # ALLOW_INDEXING=false (иначе поисковики проиндексируют копию сайта)
docker compose --env-file .env.staging -p whiskers-staging up -d --build
```

### Чтобы Mac работал сам после перезагрузки

- Docker Desktop → Settings → General → включите «Start Docker Desktop when you sign in».
- Системные настройки → Пользователи и группы → автоматический вход для пользователя, под которым работает Docker.
- Не давать засыпать и включаться после отключения света:
  ```bash
  sudo pmset -a sleep 0 disksleep 0 autorestart 1
  ```
- У всех сервисов стоит `restart: unless-stopped`, поэтому после старта Docker они поднимутся сами.

## Переменные окружения

| Переменная | Обязательна | Что это |
| --- | --- | --- |
| `APP_URL` | да | Адрес сайта без `/` на конце, нужен для ссылок в письмах |
| `APP_PORT` | нет | Порт на самом Mac (по умолчанию 3000), снаружи не виден |
| `ALLOW_INDEXING` | нет | По умолчанию сайт открыт для поисковиков (`robots.txt`, `sitemap.xml`). `false` на стейджинге и временных доменах: noindex и запрет в `robots.txt` |
| `GOOGLE_SITE_VERIFICATION`, `YANDEX_VERIFICATION` | нет | Код подтверждения из Google Search Console и Яндекс Вебмастера (только значение `content` из их `<meta>`-тега) |
| `POSTGRES_PASSWORD` | да | Пароль базы, любая длинная случайная строка (`openssl rand -hex 24`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | при первом запуске | Первый суперадмин. Создаётся, только если такого email ещё нет |
| `RESEND_API_KEY`, `MAIL_FROM` | нет | Отправка писем с приглашениями и сбросом пароля через [Resend](https://resend.com). Без них ссылка пишется в лог `app`, а приглашение всё равно можно скопировать в админке |
| `TELEGRAM_BOT_TOKEN` | нет | Токен бота от @BotFather: уведомления админам и бот для обновлений сайта |
| `TELEGRAM_ADMIN_IDS` | для бота | Числовые Telegram id (или @username) админов через запятую. Только им бот разрешает менять сайт |
| `TELEGRAM_VOLUNTEER_IDS` | нет | Telegram id (или @username) волонтёров через запятую. Им бот разрешает только вносить расходы и донаты |
| `WHISPER_URL` | нет | Адрес whisper-server для голосовых сообщений боту, обычно `http://host.docker.internal:8178` |
| `BOT_RATES` | нет | Курсы для сумм не в динарах, например `EUR=117.2,USD=100` |
| `CLOUDFLARE_TUNNEL_TOKEN` | да | Токен туннеля Cloudflare |
| `RESTIC_REPOSITORY`, `RESTIC_PASSWORD` | да | Куда складывать бэкапы и пароль шифрования |
| `BACKUP_ACCESS_KEY_ID`, `BACKUP_SECRET_ACCESS_KEY` | для S3/B2 | Ключи доступа к хранилищу бэкапов |
| `BACKUP_HOUR` | нет | Час ночного бэкапа по Белграду (по умолчанию 3) |
| `DISK_WARN_PERCENT` | нет | При каком заполнении диска предупреждать (по умолчанию 85%) |
| `AI_ENABLED`, `OLLAMA_URL`, `OLLAMA_MODEL` | нет | Автоперевод карточек котов с русского на английский и сербский. Ollama ставится прямо на Mac, не в Docker: `ollama pull gemma4:26b`, затем `AI_ENABLED=true` |

## Уведомления в Telegram

1. Создайте бота у @BotFather и впишите токен в `TELEGRAM_BOT_TOKEN`.
2. Каждый админ пишет боту любое сообщение.
3. Узнать свой chat id: откройте `https://api.telegram.org/bot<ТОКЕН>/getUpdates` и найдите `"chat":{"id":...}`. Либо напишите @userinfobot.
4. Админ вписывает это число в админке: «Профиль» → «Telegram chat id для уведомлений».

Вход в админку всегда по email и паролю.

### Бот для обновлений сайта

Тот же бот принимает от админов обычные сообщения («Барсику сделали тесты, FIV отрицательный, 4200 дин в Vet Plus» + фото чека, «Новая кошка Мила, 3 месяца» + фото, «Пришло 50 евро от Анны на Лаки») и меняет сайт: новые коты, анкета и статус, новости в хронике, фото в галерею, пожертвования и расходы. Сообщение разбирает локальная модель Ollama (`OLLAMA_MODEL`); бот показывает, что изменит, и записывает только после кнопки «Сохранить». Уточнение можно просто дописать следующим сообщением.

- Сервис `bot` в `docker-compose.yml` (код в `src/bot`), запускается вместе с остальными.
- Пускает только `TELEGRAM_ADMIN_IDS`; незнакомому человеку бот отвечает его id, чтобы его можно было добавить.
- Чтобы было видно, кто внёс запись, каждый админ вписывает свой Telegram id в админке: «Профиль» → «Telegram chat id для уведомлений» (id бот присылает сам). Тогда записи из бота идут от его имени, в таблице денег это колонка «Внёс», и туда же приходят уведомления. Команды `/link` больше нет: бот не может проверить, что email принадлежит тому, кто его пишет.
- Тексты пишутся по-русски, английский и сербский переводятся автоматически (нужен `AI_ENABLED=true`). Расход без чека и без причины сохраняется черновиком.
- Голосовые сообщения распознаёт [whisper.cpp](https://github.com/ggml-org/whisper.cpp) прямо на Mac (модель large-v3-turbo, ~1 секунда на короткое голосовое), дальше они идут как обычный текст. Установка:
  ```sh
  brew install whisper-cpp ffmpeg
  mkdir -p ~/whisper-models && curl -L -o ~/whisper-models/ggml-large-v3-turbo.bin \
    https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin
  cp docker/whisper/com.whiskers.whisper.plist ~/Library/LaunchAgents/
  launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.whiskers.whisper.plist
  ```
  и `WHISPER_URL=http://host.docker.internal:8178` в `.env.production`. В plist прописан путь `/Users/macstudio`; на другом Mac его надо поправить.

### Расходы и донаты через бота

Волонтёры вносят деньги прямо в Telegram, без админки и без Google-таблицы. Записи сразу попадают на сайт.

- Кнопки «🧾 Расход» и «💚 Донат» под полем ввода (или `/expense`, `/donation`). Бот спрашивает по шагам: сумму (можно `20 eur`, курс из `BOT_RATES`), дату (кнопки «Сегодня» / «Вчера» или `12.11`), котов (только тех, кто сейчас у нас, можно несколько: сумма делится поровну), а дальше для расхода категорию, описание и фото чека или «Без чека» с причиной, для доната способ оплаты, от кого и комментарий.
- Перед записью бот показывает сводку с кнопками «Сохранить» и «Исправить». После записи сутки можно нажать «Отменить запись».
- Донат на нескольких котов записывается отдельной строкой на каждого кота с равной долей. Расход остаётся одной записью с несколькими котами.
- Фото чеков сжимаются до WebP (длинная сторона до 2000 px, обычно 200–400 КБ вместо нескольких МБ) и хранятся вместе с остальными файлами сайта на Mac, в томе `uploads`, и попадают в ночной бэкап. Посмотреть их можно в админке, в карточке расхода.
- Пускает `TELEGRAM_ADMIN_IDS` и `TELEGRAM_VOLUNTEER_IDS`. Незнакомому человеку бот отвечает его id, чтобы его можно было добавить.

## Бэкапы

- Каждую ночь в `BACKUP_HOUR` сервис `backup` делает дамп базы и копию загруженных файлов через [restic](https://restic.net). Всё шифруется паролем `RESTIC_PASSWORD` ещё до отправки.
- Хранятся 14 ежедневных, 8 еженедельных и 12 ежемесячных копий.
- Результат каждого бэкапа и предупреждение о заполненном диске появляются в блоке «Системные события» на главной админки у суперадмина.
- Хранилище: подойдёт Backblaze B2 (первые 10 ГБ бесплатно). Создайте bucket и Application Key, затем:
  ```
  RESTIC_REPOSITORY=s3:https://s3.<регион>.backblazeb2.com/<bucket>/production
  BACKUP_ACCESS_KEY_ID=<keyID>
  BACKUP_SECRET_ACCESS_KEY=<applicationKey>
  ```
- Без облака можно хранить копии на самом Mac (или на внешнем диске): `BACKUP_LOCAL_DIR=/Users/<user>/whiskers-backups/restic` и `RESTIC_REPOSITORY=/backups/production`. Это защищает от ошибок в данных, но не от поломки самого Mac, поэтому облако лучше добавить.
- **Сохраните `RESTIC_PASSWORD` в менеджере паролей.** Без него бэкапы не прочитать.

Сделать бэкап прямо сейчас и посмотреть список копий:

```bash
docker compose --env-file .env.production -p whiskers exec backup backup.sh
docker compose --env-file .env.production -p whiskers exec backup restic snapshots
```

### Восстановление из бэкапа

```bash
docker compose --env-file .env.production -p whiskers stop app tunnel
docker compose --env-file .env.production -p whiskers --profile restore run --rm restore           # последняя копия
docker compose --env-file .env.production -p whiskers --profile restore run --rm restore 0a453cda  # конкретная копия
docker compose --env-file .env.production -p whiskers up -d
```

Восстановление заменяет текущую базу и файлы содержимым копии.

## Обновление

```bash
git pull
docker compose --env-file .env.production -p whiskers up -d --build
```

Миграции базы применятся сами при старте. Обновлять лучше сначала staging, потом production.

## Переезд на облачный сервер

1. Сделайте свежий бэкап на Mac (`exec backup backup.sh`).
2. На сервере поставьте Docker, склонируйте репозиторий, перенесите `.env.production` с тем же `RESTIC_REPOSITORY` и `RESTIC_PASSWORD`.
3. Запустите `up -d --build`, остановите `app tunnel`, выполните восстановление, снова `up -d`.
4. Переключите Public Hostname туннеля или DNS на новый сервер и остановите проект на Mac.

## Разработка

Нужны Node.js 22 и локальный PostgreSQL 16.

```bash
npm install
cp .env.example .env    # DATABASE_URL=postgresql://whiskers:whiskers@localhost:5432/whiskers
                        # STORAGE_DIR=./data/uploads, APP_URL=http://localhost:3000
npx prisma migrate dev  # создаёт таблицы и запускает seed
npm run dev
```

Проверки: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

Тексты интерфейса лежат в `src/lib/i18n/dictionaries/` (en, ru, sr). Тексты из базы хранятся как `{ "en": "...", "ru": "...", "sr": "..." }` и показываются по цепочке: выбранный язык → английский → язык оригинала.

Карточку кота админ заполняет только по-русски. При сохранении пустые английские и сербские тексты переводит локальная модель через Ollama (`src/lib/ai/`). Машинные переводы помечены «авто»: если поменять русский текст, они обновятся сами, а исправленные вручную останутся. Без `AI_ENABLED=true` кот сохраняется без перевода, и сайт показывает русский текст.

Цвета и шрифты задаются токенами в `src/app/globals.css` (`@theme`). Когда будет брендбук, менять нужно в первую очередь там.
