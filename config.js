/* Конфигурация страницы Rust-сервера.
   Все поля можно менять без редактирования script.js. */

window.SERVER_CONFIG = {
  ip: "long.eueast.rustoria.co",
  port: 28010,
  serverName: "Пример Rust-сервера",
  badge: "DEMO / TEMPLATE",
  description: "Демонстрационная конфигурация. Адрес long.eueast.rustoria.co:28010 используется только как пример подключения. Замените его на адрес своего сервера.",
  refreshInterval: 60,

  // Список серверов для переключателя. Добавляй новые объекты с уникальным id.
  servers: [
    { id: "main", name: "Основной сервер", ip: "long.eueast.rustoria.co", port: 28010, description: "Демонстрационный сервер — замени адрес на свой.", wipeAt: "" }
  ],
  nextWipeAt: "", // ISO 8601, например 2027-01-01T18:00:00Z

  leaderboard: [
    // { name: "PlayerName", score: 1250, metric: "часов" }
  ],
  news: [
    // { title: "Открытие сервера", date: "2026-12-19", text: "Добро пожаловать!", url: "https://example.com" }
  ],

  // Карта: заполни seed и размер текущей карты, если они известны.
  mapSeed: null,
  mapSize: 4750,
  mapImageUrl: "",
  // Координаты Rust: X и Z в метрах относительно центра карты.
  mapMarkers: [
    // { name: "Launch Site", x: 420, z: -310, description: "Монумент" }
  ],
  // Радиус зоны задаётся в метрах.
  mapZones: [
    // { name: "Safe zone", x: 0, z: 0, radius: 250, type: "safe" }
  ],

  // Галерея: укажи пути к изображениям в репозитории, например assets/gallery/base-01.jpg.
  gallery: [
    // { title: "База у берега", src: "assets/gallery/base-01.jpg" }
  ],

  // Добавляй реальные даты вайпов в формате ISO 8601 UTC.
  wipeHistory: [
    // { label: "Декабрьский вайп", date: "2026-12-03T19:00:00Z", note: "Карта + BP" }
  ],

  // Справочник событий Rust. Это не live-статус активных событий.
  events: [
    { name: "Cargo Ship", description: "Грузовой корабль с контейнерами и тяжёлой охраной." },
    { name: "CH-47 Chinook", description: "Транспортный вертолёт и событие с locked crate." },
    { name: "Patrol Helicopter", description: "Патрульный вертолёт в воздушном пространстве." },
    { name: "Airdrop", description: "Самолёт сбрасывает груз с припасами." },
    { name: "Bradley APC", description: "Боевая машина на территории Launch Site." }
  ],

  rules: [
    { title: "Запрет читов", text: "Использование читов и стороннего ПО для получения преимущества запрещено." },
    { title: "Уважение", text: "Соблюдайте правила общения и уважайте других игроков." },
    { title: "Эксплойты", text: "Использование ошибок игры для получения преимущества запрещено." }
  ],

  team: [],
  discord: "",
  donate: "",
  apply: ""
};
