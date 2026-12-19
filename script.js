/* ============================================
   rust-server-page — script.js

   Получает информацию о сервере через
   публичный Steam Web API (без API-ключа).
   ============================================ */

(async function init() {
    const { ip, port } = SERVER_CONFIG;

    // ----- Проверка конфига -----
    if (!ip || ip === "YOUR_SERVER_IP") {
        renderError("IP не указан", "Укажите IP сервера в config.js");
        return;
    }

    // ----- Адрес для Steam Web API (без ключа) -----
    const steamApiUrl =
        `https://api.steampowered.com/ISteamApps/GetServersAtAddress/v1/` +
        `?addr=${encodeURIComponent(ip)}:${port}&format=json`;

    // ----- Заполняем адрес и кнопку сразу -----
    document.getElementById("server-address").textContent = `${ip}:${port}`;
    document.getElementById("connect-btn").href = `steam://connect/${ip}:${port}`;

    try {
        const response = await fetch(steamApiUrl);

        if (!response.ok) {
            throw new Error(`Ошибка HTTP: ${response.status}`);
        }

        const data = await response.json();

        if (
            !data.response ||
            !Array.isArray(data.response.servers) ||
            data.response.servers.length === 0
        ) {
            throw new Error("Сервер не найден в Steam");
        }

        // Rust App ID = 252490
        const RUST_APP_ID = 252490;
        const rustServers = data.response.servers.filter(
            (server) => Number(server.appid) === RUST_APP_ID
        );

        if (rustServers.length === 0) {
            throw new Error("Rust-сервер не найден по указанному адресу");
        }

        const server = rustServers[0];

        // ----- Заполняем интерфейс -----
        document.getElementById("server-name").textContent =
            server.name || "Без названия";

        const players = Number(server.players) || 0;
        const maxPlayers = Number(server.max_players) || 0;

        document.getElementById("players").textContent =
            maxPlayers > 0 ? `${players} / ${maxPlayers}` : String(players);

        document.getElementById("map").textContent =
            server.map || "Неизвестно";

        const queue = Number(server.queued_players) || 0;
        document.getElementById("queue").textContent = String(queue);

        // ----- Прогресс-бар -----
        const ratio =
            maxPlayers > 0 ? Math.min((players / maxPlayers) * 100, 100) : 0;

        document.getElementById("players-progress").style.width = `${ratio}%`;
        document.getElementById("players-ratio").textContent =
            `${Math.round(ratio)}%`;

        // ----- Статус -----
        const statusEl = document.getElementById("server-status");
        statusEl.textContent = "Онлайн";
        statusEl.classList.remove("loading");
        statusEl.classList.add("online");
    } catch (error) {
        console.error("Не удалось получить информацию о сервере:", error);
        renderError(
            "Сервер недоступен",
            "Не удалось получить данные о сервере. Возможно, он офлайн или скрыт от Steam."
        );
    }

    // ----- Отрисовка ошибки -----
    function renderError(title, description) {
        document.getElementById("server-name").textContent = title;

        const statusEl = document.getElementById("server-status");
        statusEl.textContent = "Офлайн";
        statusEl.classList.remove("loading", "online");
        statusEl.classList.add("offline");

        document.getElementById("players").textContent = "—";
        document.getElementById("map").textContent = "—";
        document.getElementById("queue").textContent = "—";

        if (description) {
            const footer = document.querySelector(".footer .disclaimer");
            if (footer) footer.textContent = description;
        }
    }
})();
