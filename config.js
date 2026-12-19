/* Конфигурация Rust Server Page.
   Все публичные настройки хранятся здесь. Не добавляй API-ключи и пароли. */

window.SERVER_CONFIG = {
  // Демонстрационный сервер из официальной вкладки Rust.
  // Это не официальный сайт Facepunch и не означает партнёрство.
  ip: "79.137.98.16",
  port: 28015,
  serverName: "[EU] Facepunch 1",
  badge: "OFFICIAL SERVER / DEMO",
  description: "Демонстрация шаблона на официальном сервере Facepunch в Европе. Rust Server Page не связан с Facepunch Studios.",
  // Публичный GAMEMONITORING API. ID 6572124 — [EU] Facepunch 1.
  statusProvider: "gamemonitoring",
  gameMonitoringId: "6572124",
  refreshInterval: 300,

  // Укажи только проверенные характеристики. Неизвестные значения оставь пустыми.
  serverProfile: {
    region: "Европа",
    platform: "PC",
    serverType: "Официальный",
    gameMode: "Vanilla",
    teamLimit: "—",
    gatherRate: "—",
    wipeSchedule: "—",
    blueprintWipe: "—",
    tags: ["Официальный", "Vanilla", "Без модов"]
  },

  servers: [
    {
      id: "facepunch-eu-1",
      name: "[EU] Facepunch 1",
      ip: "79.137.98.16",
      port: 28015,
      statusProvider: "gamemonitoring",
      gameMonitoringId: "6572124",
      description: "Официальный европейский сервер Facepunch. Адрес приведён как пример для демонстрации шаблона.",
      wipeAt: ""
    }
  ],

  // Публичные сведения о текущей карте по данным каталога RustData на 19.12.2026.
  // Seed и размер могут измениться после вайпа.
  mapSeed: 1291435108,
  mapSize: 4500,
  mapImageUrl: "https://files.facepunch.com/rust/map-images/1cbf46a4310b52cba5c81c3f0dec1b0024a3d1e7509b7b8889d4dd2b17557cec/proceduralmap.4500.1796323498952.291_1cbf46a4310b52cba5c81c3f0dec1b00.jpg",
  mapMarkers: [],
  mapZones: [],

  nextWipeAt: "",
  wipeHistory: [],

  leaderboard: [],
  news: [],

  gallery: [],

  // Это справочник игровых событий, а не определение активных событий сервера.
  events: [
    { name: "Cargo Ship", description: "Грузовой корабль с контейнерами и охраной." },
    { name: "CH-47 Chinook", description: "Транспортный вертолёт и событие с locked crate." },
    { name: "Patrol Helicopter", description: "Патрульный вертолёт." },
    { name: "Airdrop", description: "Самолёт сбрасывает груз с припасами." },
    { name: "Bradley APC", description: "Боевая машина на территории Launch Site." }
  ],

  rules: [],
  team: [],

  // Брендинг сайта можно менять без редактирования CSS.
  branding: {
    pageTitle: "Rust Server Page — Official Server Demo",
    accent: "#c6532d",
    accentLight: "#ef7549",
    logoUrl: ""
  },

  // Спрячь ненужные секции или измени их порядок.
  sections: {
    status: true,
    map: true,
    gallery: true,
    wipe: true,
    events: true,
    leaderboard: true,
    news: true,
    uptime: true,
    rules: true,
    team: true,
    editor: true,
    links: true
  },
  sectionOrder: [
    "profile",
    "map",
    "gallery",
    "wipe-events",
    "community",
    "uptime",
    "rules",
    "team",
    "editor",
    "links"
  ],

  discord: "",
  donate: "",
  apply: ""
};
