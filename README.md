<p align="center">
  <img src="public/banners/start.png" alt="Уличная Шаверма" width="680" />
</p>

<h1 align="center">Уличная Шаверма — Telegram Mini App</h1>

<p align="center">
  <a href="https://t.me/ulichnaya_shaverma_bot/app">
    <img src="https://img.shields.io/badge/Telegram-@ulichnaya__shaverma__bot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white" alt="Open in Telegram" />
  </a>
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
  <img src="https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=000000" alt="Neon Postgres" />
</p>

Мини-приложение внутри Telegram для заказа уличной шавермы и напитков с панелью оператора, автообновлением статусов и уведомлениями от бота.

- **Бот / Mini App**: https://t.me/ulichnaya_shaverma_bot/app
- **Production**: https://shawarma-self.vercel.app

---

## Запуск локально

```bash
npm install
npx vercel link
npx vercel env pull .env
npm run db:seed
npx vercel dev
```

Открыть в браузере (мок-режим работает только в dev на `localhost`):
- Клиент: `http://localhost:3000/?mock=client`
- Оператор: `http://localhost:3000/?mock=admin`

---

## Переменные окружения

| Переменная | Назначение | Где задавать |
|---|---|---|
| `DATABASE_URL` | Строка подключения к Neon Postgres (pooled) | Vercel (Neon) / `.env` |
| `DATABASE_URL_UNPOOLED` | Прямое подключение к Neon (для миграций) | Vercel (Neon) / `.env` |
| `BOT_TOKEN` | Токен бота из `@BotFather` | Vercel (Secret) / `.env` |
| `ADMIN_IDS` | Telegram ID операторов через запятую | Vercel / `.env` |
| `ALLOW_MOCK_AUTH` | `1` для локального мок-режима (**не задавать на Vercel**) | Только локальный `.env` |

---

## API

| Метод и путь | Доступ | Описание |
|---|---|---|
| `GET /api/me` | Все | Текущий пользователь и флаг `isAdmin` |
| `GET /api/menu` | Все | Категории и блюда (`?all=1` — со скрытыми для оператора) |
| `GET /api/orders` | Все | Заказы клиента (`?scope=all` — все заказы для оператора) |
| `POST /api/orders` | Все | Оформление заказа с пересчётом цен на сервере |
| `GET /api/orders/:id` | Владелец / Оператор | Детали заказа (чужой → `404`) |
| `PATCH /api/orders/:id` | Оператор / Клиент | Смена статуса (+ уведомление бота) или отмена нового заказа |
| `POST/PATCH /api/admin/categories` | Оператор | Создание и редактирование категорий |
| `POST/PATCH /api/admin/items` | Оператор | Создание, редактирование, скрытие и наличие блюд |
| `POST /api/bot` | Telegram Webhook | Приветственный баннер на `/start` с кнопкой «Открыть меню» |
