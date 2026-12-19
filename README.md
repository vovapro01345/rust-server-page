# rust-server-page

Информационная страница для **Rust-сервера**. Показывает статус, игроков, карту, очередь, таймер до вайпа, историю онлайна, галерею, правила и команду. Данные берутся из **Steam Web API** — без API-ключей.

> **Шаблон.** Форкни → впиши IP → готово.

## 🚀 Демо

```
https://vovapro01345.github.io/rust-server-page/
```

## ⚡ Быстрый старт

1. **Форкни** репозиторий.
2. Открой `config.js` и поменяй `ip` / `port` на свои.
3. `Settings → Pages → Deploy from a branch → main / (root)`.
4. Готово.

## ✨ Что внутри

| Фича | Где |
|---|---|
| Статус, игроки, карта, очередь | Steam Web API |
| Прогресс-бар заполненности | `players / max_players` |
| Таймер до вайпа | `wipeDay`, `wipeHour` |
| День цикла | `lastWipeDate`, `wipeCycleDays` |
| Спарклайн онлайна (24ч) | `localStorage` |
| Тёмная/светлая тема | кнопка справа сверху |
| Ping до API | `performance.now()` |
| Поделиться | `navigator.share()` |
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

- **MOTD** не показывается — Steam Web API его не возвращает.
- **Спарклайн** хранится в `localStorage` — у каждого пользователя свои данные.
- **QR-код** использует внешний сервис `api.qrserver.com` (бесплатный, без ключа). Если не хотите зависимость — уберите `setupQr()` в `script.js`.
- **PWA** работает только по HTTPS (GitHub Pages — ок).

## 🛠️ Кастомизация

- Цвета → `style.css` (`:root` и `[data-theme="light"]`)
- Фичи, правила, команда, галерея → `config.js`
- Ссылки Discord / Donate / Apply → `config.js`

## 📜 Лицензия

[MIT](LICENSE) © 2026 vovapro01345
