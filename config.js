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

    // --- ВАЙП ---
    wipeDay: 4,                          // 0=Вс, 1=Пн, ..., 4=Чт
    wipeHour: 19,                        // час в UTC
    wipeCycleDays: 30,                   // длина цикла (дней)
    lastWipeDate: "2024-11-28T19:00:00Z", // ISO-дата последнего вайпа

    // --- ФИЧИ ---
    features: [
        { icon: "⚡", title: "Vanilla",       desc: "Без модов и рейтов" },
        { icon: "🗺️", title: "Map 4750",      desc: "Большая процедурная карта" },
        { icon: "👥", title: "Max 200",       desc: "До 200 игроков" },
        { icon: "🛡️", title: "Active Admins", desc: "Модерация 24/7" }
    ],

    // --- ПРАВИЛА (аккордеон) ---
    rules: [
        { title: "Запрет читов", text: "Любое использование читов, макросов и стороннего ПО — мгновенный бан без разбора." },
        { title: "Без оскорблений", text: "Уважайте других игроков. Токсичность наказывается временным баном." },
        { title: "Рейд-лимиты", text: "Рейд чужой базы разрешён в любое время. Ограничений по времени нет." },
        { title: "Запрет эксплойтов", text: "Использование багов игры для преимущества — бан." },
        { title: "Активность", text: "Низкая активность в течение 7 дней может привести к удалению базы." }
    ],

    // --- КОМАНДА / АДМИНЫ ---
    team: [
        { name: "Owner",    role: "Основатель",     avatar: "" },
        { name: "Admin1",   role: "Главный админ",  avatar: "" },
        { name: "Mod1",     role: "Модератор",      avatar: "" },
        { name: "Mod2",     role: "Модератор",      avatar: "" }
    ],

    // --- ГАЛЕРЕЯ (пути к картинкам, пусто = скрыть) ---
    gallery: [
        // "screenshots/1.jpg",
        // "screenshots/2.jpg",
        // "screenshots/3.jpg"
    ],

    // --- ССЫЛКИ (пусто = скрыть блок) ---
    discord: "https://rustoria.co/vanilla/rules",
    donate:  "https://boosty.to/your-page",      // Ko-fi / Boosty / ЮMoney
    apply:   "https://forms.gle/your-form"        // Google Forms / Formspree

    // --- ЗВУК ---
    // (синтезируется через Web Audio, файл не нужен)
};
