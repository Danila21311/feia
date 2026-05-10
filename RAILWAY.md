# Деплой на Railway

## Быстрый старт

1. Создайте проект на [Railway](https://railway.app) → **New Project** → **Deploy from GitHub** (или CLI).
2. Выберите репозиторий с этим приложением. Сборка пойдёт по **`Dockerfile`** (см. `railway.toml`).
3. В **Variables** добавьте переменные (см. ниже). Для публичного URL клиента задайте **`NEXT_PUBLIC_APP_URL`** = `https://<ваш-домен>.up.railway.app` (или свой домен), иначе часть запросов с браузера может строиться неверно.

   **Важно (Docker):** в `Dockerfile` для стадии сборки объявлены `ARG` для всех `NEXT_PUBLIC_*`. Если платформа всё равно не прокидывает их в `docker build`, приложение подставляет Supabase из **переменных рантайма** контейнера (скрипт в root layout + чтение `process.env` без статического инлайна в middleware и API). Переменные в **Variables** по-прежнему обязательны; после смены значений — **редеплой**.
4. В настройках сервиса включите **Generate Domain** или привяжите свой домен.

## Переменные окружения

Обязательные для работы приложения (как в локальном `.env.local`):

| Переменная | Описание |
|------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` или `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | anon / publishable key |

Рекомендуется:

| Переменная | Описание |
|------------|----------|
| `NEXT_PUBLIC_APP_URL` | Публичный URL сайта **с** `https://`, без слэша в конце. Совпадает с тем, что открывают пользователи. |

На Railway при деплое часто доступны `RAILWAY_PUBLIC_DOMAIN` и `PORT` — серверные вызовы к своему API в `api.ts` подставят базу из домена Railway, если не задан `NEXT_PUBLIC_APP_URL` (только на сервере; для **клиентского** бандла лучше явно задать `NEXT_PUBLIC_APP_URL` при сборке).

## Порты

Контейнер слушает **`PORT`** (по умолчанию 3000). Railway подставляет свой `PORT` автоматически — менять `CMD` не нужно.

## После деплоя

- В Supabase: **Authentication → URL configuration** добавьте production URL в **Site URL** и **Redirect URLs**.
- При смене домена обновите `NEXT_PUBLIC_APP_URL` и пересоберите сервис.
