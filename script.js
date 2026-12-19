/* ============================================
   rust-server-page — script.js
   ============================================ */

(async function init() {
    const cfg = SERVER_CONFIG;
    const RUST_APP_ID = 252490;

    // ---------- Проверка конфига ----------
    if (!cfg.ip || cfg.ip === "YOUR_SERVER_IP") {
        showError("IP не указан", "Укажите IP сервера в config.js");
        return;
    }

    // ---------- Статика ----------
    document.getElementById("server-address").textContent = `${cfg.ip}:${cfg.port}`;
    document.getElementById("connect-btn").href = `steam://connect/${cfg.ip}:${cfg.port}`;

    if (cfg.badge) {
        document.getElementById("hero-badge").textContent = cfg.badge;
    }
    if (cfg.description) {
        document.getElementById("server-desc").textContent = cfg.description;
    }

    renderFeatures(cfg.features);
    setupDiscord(cfg.discord);

    // ---------- Вайп-таймер ----------
    if (cfg.wipeDay != null && cfg.wipeHour != null) {
        updateWipeTimer();
        setInterval(updateWipeTimer, 60_000);
    } else {
        document.getElementById("wipe-card").style.display = "none";
    }

    // ---------- Копирование IP ----------
    setupCopyButton();

    // ---------- Загрузка данных ----------
    await fetchServerData();

    // ---------- Авто-обновление ----------
    if (cfg.refreshInterval && cfg.refreshInterval > 0) {
        setInterval(() => {
            if (document.visibilityState === "visible") {
                fetchServerData();
            }
        }, cfg.refreshInterval * 1000);
    }

    // ============================================
    //  ФУНКЦИИ
    // ============================================

    async function fetchServerData() {
        const url =
            `https://api.steampowered.com/ISteamApps/GetServersAtAddress/v1/` +
            `?addr=${encodeURIComponent(cfg.ip)}:${cfg.port}&format=json`;

        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();
            const servers = (data.response?.servers || [])
                .filter(s => Number(s.appid) === RUST_APP_ID);

            if (servers.length === 0) throw new Error("not found");

            const s = servers[0];
            const players    = Number(s.players)        || 0;
            const maxPlayers = Number(s.max_players)    || 0;
            const queue      = Number(s.queued_players) || 0;

            document.getElementById("server-name").textContent =
                s.name || cfg.description || "Rust Server";
            document.getElementById("players").textContent     = players;
            document.getElementById("max-players").textContent = maxPlayers;
            document.getElementById("map").textContent         = s.map || "—";
            document.getElementById("queue").textContent       = queue;

            const pct = maxPlayers > 0
                ? Math.min((players / maxPlayers) * 100, 100)
                : 0;
            document.getElementById("progress").style.width = pct + "%";

            setStatus("online", "Онлайн");
        } catch (err) {
            console.error("Steam API error:", err);
            setStatus("offline", "Офлайн");
            document.getElementById("players").textContent = "—";
            document.getElementById("max-players").textContent = "—";
            document.getElementById("map").textContent = "—";
            document.getElementById("queue").textContent = "—";
            document.getElementById("progress").style.width = "0%";
        }
    }

    function setStatus(state, text) {
        const badge = document.getElementById("status-badge");
        badge.className = "status-badge " + state;
        document.getElementById("status-text").textContent = text;
    }

    function renderFeatures(features) {
        const grid = document.getElementById("features-grid");
        if (!features || features.length === 0) {
            grid.style.display = "none";
            return;
        }
        grid.innerHTML = features.map(f => `
            <div class="feature-card">
                <span class="feature-icon">${f.icon}</span>
                <div class="feature-title">${f.title}</div>
                <div class="feature-desc">${f.desc}</div>
            </div>
        `).join("");
    }

    function setupDiscord(url) {
        const section = document.getElementById("links-section");
        if (!url) {
            section.style.display = "none";
            return;
        }
        document.getElementById("discord-link").href = url;
    }

    function setupCopyButton() {
        const btn = document.getElementById("copy-btn");
        btn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(`${cfg.ip}:${cfg.port}`);
                btn.textContent = "✓";
                btn.style.color = "var(--green)";
                setTimeout(() => {
                    btn.textContent = "📋";
                    btn.style.color = "";
                }, 1500);
            } catch {
                btn.textContent = "✗";
                setTimeout(() => btn.textContent = "📋", 1500);
            }
        });
    }

    function updateWipeTimer() {
        const now = new Date();
        const target = new Date();
        target.setUTCHours(cfg.wipeHour, 0, 0, 0);

        let daysUntil = cfg.wipeDay - target.getUTCDay();
        if (daysUntil < 0) daysUntil += 7;
        if (daysUntil === 0 && now >= target) daysUntil = 7;

        target.setUTCDate(target.getUTCDate() + daysUntil);

        const diff  = target - now;
        const days  = Math.floor(diff / 86_400_000);
        const hours = Math.floor((diff % 86_400_000) / 3_600_000);
        const mins  = Math.floor((diff % 3_600_000) / 60_000);

        document.getElementById("wipe-timer").textContent =
            `${days}д ${hours}ч ${mins}м`;
    }

    function showError(title, message) {
        document.getElementById("server-name").textContent = title;
        document.getElementById("server-desc").textContent = message;
        setStatus("offline", "Ошибка");
    }
})();
