/* ============================================
   rust-server-page — config.js

   Все настройки сервера здесь.
   ============================================ */

const SERVER_CONFIG = {
    // --- СЕРВЕР ---
    ip: "long.eueast.rustoria.co",
    port: 28010,

    // --- ОПИСАНИЕ ---
    badge: "LONG",
    description: "Rustoria EU East Long — vanilla сервер с ежемесячным вайпом",

    // --- АВТООБНОВЛЕНИЕ (секунды, 0 = выключить) ---
    refreshInterval: 30,

    // --- ВАЙП (UTC) ---
    wipeDay: 4,     // 0=Вс, 1=Пн, ..., 4=Чт
    wipeHour: 19,   // час в UTC

    // --- ФИЧИ СЕРВЕРА ---
    features: [
        { icon: "⚡", title: "Vanilla",       desc: "Без модов и рейтов" },
        { icon: "🗺️", title: "Map 4750",      desc: "Большая процедурная карта" },
        { icon: "👥", title: "Max 200",       desc: "До 200 игроков" },
        { icon: "🛡️", title: "Active Admins", desc: "Модерация 24/7" }
    ],

    // --- СОЦСЕТИ (пусто = скрыть блок) ---
    discord: "https://rustoria.co/vanilla/rules"
};
