# Keitaro Campaign Manager

Приложение создаёт кампании с георедиректом и резервным потоком, загружает существующие кампании и редактирует состав офферов. Интерфейс на Next.js обращается к FastAPI через `/api`. Опубликованный состав хранится в Keitaro, а черновики, архив и закрепления долей — в PostgreSQL.

## Установка

Понадобятся Python 3.13, Poetry 2.x, Node.js 24 с npm и запущенный PostgreSQL. Миграции и сквозной сценарий проверены на PostgreSQL 15. [Установка Poetry](https://python-poetry.org/docs/#installation)

```bash
git clone --branch feat/keitaro-campaign-manager https://github.com/Mart22052006/keitaro-campaign-manager.git
cd keitaro-campaign-manager
poetry env use python3.13
poetry install
npm --prefix frontend ci
```

## Настройки окружения

При первом запуске скопируйте шаблон в `app/backend/.env`.

```bash
cp -n app/backend/.env.example app/backend/.env
```

Впишите свой ключ в `KEITARO_API_KEY`. Его можно получить через кнопку «API ключ» после входа на стенд. [Учебный стенд Keitaro](https://keitaro-for-tests.etolegko.com/admin/)

| Переменная | Назначение |
| --- | --- |
| `KEITARO_BASE_URL` | Адрес Admin API. Шаблон указывает на учебный стенд и содержит суффикс `/admin_api/v1`. |
| `KEITARO_API_KEY` | Ключ аккаунта на стенде. |
| `KEITARO_DOMAIN_ID`, `KEITARO_GROUP_ID`, `KEITARO_TRAFFIC_SOURCE_ID` | Домен, группа и источник для новых кампаний. Для стенда используются `1813`, `10332` и `836`. |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Адрес, порт и база PostgreSQL. В шаблоне заданы `127.0.0.1`, `5432` и `keitaro_campaign_manager`. |
| `DB_USER`, `DB_PASS` | Роль PostgreSQL и её пароль. Пустой `DB_USER` использует имя пользователя ОС. `DB_PASS` можно оставить пустым, если локальное подключение допускается без пароля. |

## База данных и миграции

Создайте базу один раз. Команда ниже подходит для настроек из шаблона, если у вашей локальной роли есть право создавать базы. Для другой роли, хоста или порта укажите параметры из `.env`.

```bash
createdb -h 127.0.0.1 -p 5432 keitaro_campaign_manager
```

Примените миграции из корня проекта. `current` показывает применённую версию, а `check` сверяет схему с моделями SQLAlchemy.

```bash
poetry run alembic upgrade head
poetry run alembic current
poetry run alembic check
```

## Запуск

Запустите FastAPI из корня проекта в первом терминале. Скрипт запускает два воркера Uvicorn.

```bash
poetry run bash app/backend/run.sh
```

Чтобы задать другое число воркеров, передайте переменную `KEITARO_API_WORKERS` при запуске.

```bash
KEITARO_API_WORKERS=4 poetry run bash app/backend/run.sh
```

Для разработки с автоматической перезагрузкой используйте отдельную команду.

```bash
poetry run uvicorn app.backend.main:app --reload --env-file app/backend/.env --host 127.0.0.1 --port 8000
```

Из того же каталога во втором терминале запустите Next.js.

```bash
npm --prefix frontend run dev
```

По умолчанию Next.js слушает порт `3000` и перенаправляет `/api/*` в FastAPI на `127.0.0.1:8000`. [Интерфейс](http://localhost:3000/) · [OpenAPI](http://127.0.0.1:8000/docs)

## Запуск через Docker Compose

Подготовьте `app/backend/.env` по инструкции выше. Для контейнеров Compose задаёт собственные `DB_*`, а настройки Keitaro берёт из этого файла.

```bash
docker compose up --build -d
docker compose ps
```

Compose запускает PostgreSQL 15, применяет миграции Alembic и затем поднимает FastAPI и Next.js. Данные хранятся в томе `postgres-data`. База доступна внутри сети Compose. [Интерфейс](http://localhost:3000/) · [OpenAPI](http://127.0.0.1:8000/docs)

Если порты заняты локальными серверами, задайте другие при запуске.

```bash
FRONTEND_PORT=13000 BACKEND_PORT=18000 docker compose up --build -d
```

Остановите контейнеры командой `docker compose down`. Том PostgreSQL сохранится.

## Форматирование и линтеры

Проверки из корня проекта после `poetry install` и `npm --prefix frontend ci`.

```bash
poetry run ruff check app/backend
poetry run black --check app/backend
npm --prefix frontend run format:check
```

Чтобы применить форматирование, выполните `poetry run black app/backend` для Python или `npm --prefix frontend run format` для TypeScript и TSX.

## Сценарий проверки

1. Создайте кампанию с кодом страны `AU` и оффером `18001`. В форме появятся ID кампании и ссылка **View in KT**.
2. Выберите кампанию и нажмите **Fetch Streams from KT**. В редакторе появятся редирект и резервный поток с оффером на `100%`.
3. Добавьте или удалите оффер, проверьте пересчёт долей и закрепление булавкой. **Cancel** возвращает опубликованный состав. **Push to KT** публикует черновик. При ошибке публикации черновик можно отправить повторно.
4. После снятия привязки напрямую в Keitaro нажмите **Fetch Streams from KT**. Оффер появится в архиве с `0%` и кнопкой **Bring Back**.
