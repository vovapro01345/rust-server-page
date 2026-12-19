# rust-server-page

Информационная страница для **Rust-сервера**. Показывает статус, игроков, карту, таймер до вайпа, историю онлайна, галерею, правила и команду.

> **Шаблон.** Форкни → впиши IP в `config.js` → готово.

## 🚀 Демо

```
https://vovapro01345.github.io/rust-server-page/
```

## ⚡ Быстрый старт

1. **Форкни** репозиторий.
2. Открой `config.js` и поменяй `ip` / `port` на свои:

   ```js
   const SERVER_CONFIG = {
       ip: "your-server-address",
       port: 28015
   };
   ```

3. Включи GitHub Pages: `Settings → Pages → Deploy from a branch → main / (root)`.
4. Через пару минут сайт заработает.

## 📡 Источник данных

**ServerStats API** — публичный, без API-ключа, с открытым CORS.

```
GET https://serverstats.cc/api/v1/tools/status?game=rust&host=<host>&port=<port>
```

Пример запроса для тестового сервера:

```
https://serverstats.cc/api/v1/tools/status?game=rust&host=long.eueast.rustoria.co&port=28010
```

> Почему не **Steam Web API**? Официальный `ISteamApps/GetServersAtAddress`
> не отдаёт CORS-заголовки — браузер блокирует прямой запрос со стороннего
> домена (включая GitHub Pages). ServerStats решает эту проблему без прокси.

## ✨ Что внутри

| Фича | Реализация |
|---|---|
| Статус, игроки, карта | ServerStats API |
| Прогресс-бар заполненности | `players.online / players.max` |
| Таймер до вайпа | `wipeDay`, `wipeHour` в `config.js` |
| День цикла | `lastWipeDate`, `wipeCycleDays` |
| Спарклайн онлайна (24ч) | `localStorage` |
| Тёмная/светлая тема | кнопка справа сверху |
| Ping до API | `performance.now()` |
| Поделиться | `navigator.share()` + fallback |
| QR-код | `api.qrserver.com` |
| Звук клика | Web Audio API (без файла) |
| Галерея | `gallery[]` в `config.js` |
| Правила | `rules[]` в `config.js` |
| Команда | `team[]` в `config.js` |
| Discord / Donate / Apply | `discord`, `donate`, `apply` |
| PWA (установка на телефон) | `manifest.json` + `sw.js` |

## 🗂️ Структура

```
rust-server-page/
├── .gitignore
├── .nojekyll
├── LICENSE
├── README.md
├── index.html
├── style.css
├── config.js
├── script.js
├── manifest.json
└── sw.js
```

## ⚠️ Ограничения

- **ServerStats:** не более **10 проверок в минуту** и **60 в час** с одного IP.
  Поэтому `refreshInterval` не стоит ставить меньше **60 секунд** (по умолчанию — 60).
- **Очередь (`queue`)** не отображается — ServerStats её не возвращает.
- **MOTD** не показывается — для этого нужен UDP-запрос (A2S_RULES), которого браузер сделать не может.
- **Спарклайн** хранится в `localStorage` — у каждого пользователя своя история.
- **QR-код** использует внешний сервис `api.qrserver.com` (бесплатный, без ключа).
  Если не хочешь зависимость — убери вызов `setupQr()` в `script.js`.
- **PWA** работает только по HTTPS (GitHub Pages — ок).

## 🛠️ Кастомизация

- **Цвета** → `style.css`, переменные в `:root` и `[data-theme="light"]`.
- **Текст, подписи, секции** → `config.js`:
  - `features[]` — карточки с иконками
  - `rules[]` — аккордеон правил
  - `team[]` — карточки админов
  - `gallery[]` — пути к скриншотам
  - `discord`, `donate`, `apply` — ссылки (пусто = скрыть)
- **Вайп** → `wipeDay` (0=Вс…4=Чт), `wipeHour` (UTC), `lastWipeDate`, `wipeCycleDays`.

## 🧪 Локальный запуск

```bash
npx serve .
# или
python3 -m http.server 8000
```

Открой `http://localhost:8000`. Прямое открытие `index.html` через `file://` может блокировать часть запросов — используй локальный сервер.

## 📜 Лицензия

[MIT](LICENSE) © 2026 vovapro01345
