/* ============================================
   rust-server-page — config.js
   ============================================ */

const SERVER_CONFIG = {
    // --- СЕРВЕР ---
    ip: "long.eueast.rustoria.co",
    port: 28010,

    // --- ОПИСАНИЕ ---
    badge: "LONG",
    description: "Rustoria EU East Long — vanilla сервер с ежемесячным вайпом",

    // --- АВТООБНОВЛЕНИЕ ---
    // ServerStats: не чаще 10 проверок/мин и 60/час с IP.
    // 60 секунд — безопасный интервал.
    refreshInterval: 60,

    // --- ВАЙП ---
    wipeDay: 4,
    wipeHour: 19,
    wipeCycleDays: 30,
    lastWipeDate: "2024-11-28T19:00:00Z",

    // --- ФИЧИ ---
    features: [
        { icon: "⚡", title: "Vanilla",       desc: "Без модов и рейтов" },
        { icon: "🗺️", title: "Map 4750",      desc: "Большая процедурная карта" },
        { icon: "👥", title: "Max 200",       desc: "До 200 игроков" },
        { icon: "🛡️", title: "Active Admins", desc: "Модерация 24/7" }
    ],

    // --- ПРАВИЛА ---
    rules: [
        { title: "Запрет читов", text: "Любое использование читов, макросов и стороннего ПО — мгновенный бан без разбора." },
        { title: "Без оскорблений", text: "Уважайте других игроков. Токсичность наказывается временным баном." },
        { title: "Рейд-лимиты", text: "Рейд чужой базы разрешён в любое время. Ограничений по времени нет." },
        { title: "Запрет эксплойтов", text: "Использование багов игры для преимущества — бан." },
        { title: "Активность", text: "Низкая активность в течение 7 дней может привести к удалению базы." }
    ],

    // --- КОМАНДА ---
    team: [
        { name: "Owner",    role: "Основатель",     avatar: "" },
        { name: "Admin1",   role: "Главный админ",  avatar: "" },
        { name: "Mod1",     role: "Модератор",      avatar: "" },
        { name: "Mod2",     role: "Модератор",      avatar: "" }
    ],

    // --- ГАЛЕРЕЯ ---
    gallery: [],

    // --- ССЫЛКИ ---
    discord: "https://rustoria.co/vanilla/rules",
    donate:  "https://boosty.to/your-page",
    apply:   "https://forms.gle/your-form"
};
