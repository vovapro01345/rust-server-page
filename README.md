# rust-server-page

Информационная страница для **Rust-сервера**. Показывает статус, количество игроков, карту, очередь и таймер до вайпа. Данные берутся из публичного **Steam Web API** — без API-ключей.

> **Это шаблон.** Форкни, впиши IP своего сервера в `config.js` — и готово.

## 🚀 Демо

После деплоя на GitHub Pages сайт будет доступен по адресу:

```
https://vovapro01345.github.io/rust-server-page/
```

## ⚡ Быстрый старт

1. **Форкни** этот репозиторий.
2. Открой `config.js` и замени IP/порт на свои:

   ```js
   const SERVER_CONFIG = {
       ip: "your-server-address",
       port: 28015
   };
   ```

3. В настройках репозитория (`Settings → Pages`) включи GitHub Pages:
   - Source: `Deploy from a branch`
   - Branch: `main`, папка `/ (root)`
4. Через пару минут сайт заработает.

## 🗂️ Структура проекта

```
rust-server-page/
├── .gitignore      # игнорируемые файлы
├── .nojekyll       # отключает Jekyll на GitHub Pages
├── LICENSE         # MIT
├── README.md       # этот файл
├── index.html      # разметка
├── style.css       # стили в духе Rust
├── config.js       # ⚙️ настройки сервера (менять здесь)
└── script.js       # логика запроса к Steam Web API
```

## 🎨 Что показывает сайт

| Поле | Источник |
|---|---|
| Название сервера | `name` из Steam API |
| Игроки | `players` / `max_players` |
| Карта | `map` |
| Очередь | `queued_players` |
| Статус | наличие сервера в ответе API |
| Прогресс-бар | `players / max_players` |
| Вайп-таймер | `wipeDay` / `wipeHour` из `config.js` |
| Фичи | массив `features` из `config.js` |

## ⚠️ Ограничения

- Steam Web API **не требует ключа** для `GetServersAtAddress`.
- **MOTD не показывается** — Steam Web API его не возвращает. Для MOTD нужен отдельный UDP-прокси.
- Если сервер **не зарегистрирован в Steam** или **скрыт** — информация не отобразится.
- Данные обновляются по таймеру `refreshInterval` (по умолчанию каждые 30 секунд, только когда вкладка активна).

## 🛠️ Кастомизация

- **Цвета** — `style.css`, переменные в `:root` (например, `--accent`).
- **Текст и подписи** — `index.html`.
- **Фичи** — массив `features` в `config.js`.
- **Вайп** — `wipeDay` (0=Вс…4=Чт) и `wipeHour` (UTC) в `config.js`.

## 📜 Лицензия

[MIT](LICENSE) — делай что хочешь, только сохрани уведомление об авторстве.
