/* ============================================
   rust-server-page — script.js
   Данные: ServerStats API (без ключа, CORS открыт)
   ============================================ */

(async function init() {
    const cfg = typeof SERVER_CONFIG !== 'undefined' ? SERVER_CONFIG : {};
    const HISTORY_KEY = 'rust-server-history-' + cfg.ip;
    const THEME_KEY = 'rust-server-theme';
    const HISTORY_MAX = 144;          // ~24ч при шаге 10 мин
    const HISTORY_STEP_MS = 600_000;  // 10 минут
    let isFetching = false;
    let hasSuccessfulResponse = false;

    // ---------- Проверка конфига ----------
    if (!cfg.ip || cfg.ip === "YOUR_SERVER_IP") {
        showError("IP не указан", "Укажите IP сервера в config.js");
        return;
    }

    // ---------- Тема ----------
    setupTheme();

    // ---------- Статика ----------
    document.getElementById("server-address").textContent = `${cfg.ip}:${cfg.port}`;
    document.getElementById("connect-btn").href = `steam://connect/${cfg.ip}:${cfg.port}`;

    if (cfg.badge) document.getElementById("hero-badge").textContent = cfg.badge;
    if (cfg.description) document.getElementById("server-desc").textContent = cfg.description;

    // ---------- QR ----------
    setupQr();

    // ---------- Фичи ----------
    renderFeatures(cfg.features);

    // ---------- Галерея ----------
    renderGallery(cfg.gallery);

    // ---------- Правила ----------
    renderRules(cfg.rules);

    // ---------- Команда ----------
    renderTeam(cfg.team);

    // ---------- Ссылки ----------
    setupLinks();

    // ---------- Вайп ----------
    if (cfg.wipeDay != null && cfg.wipeHour != null) {
        updateWipe();
        setInterval(updateWipe, 60_000);
    } else {
        document.getElementById("wipe-card").style.display = "none";
    }

    // ---------- Копирование IP ----------
    setupCopyButton();

    // ---------- Поделиться ----------
    setupShare();

    // ---------- Звук клика ----------
    setupClickSound();

    // ---------- Загрузка данных ----------
    await fetchServerData();

    // ---------- Авто-обновление ----------
    if (cfg.refreshInterval > 0) {
        setInterval(() => {
            if (document.visibilityState === "visible") fetchServerData();
        }, cfg.refreshInterval * 1000);
    }

    // ---------- PWA ----------
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // ============================================
    //  ФУНКЦИИ
    // ============================================

    function setupTheme() {
        let saved = null;
        try { saved = localStorage.getItem(THEME_KEY); } catch {}
        if (saved === 'light' || saved === 'dark') {
            document.documentElement.setAttribute('data-theme', saved);
        } else {
            const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
            document.documentElement.setAttribute('data-theme', prefersLight ? 'light' : 'dark');
        }
        updateThemeIcon();

        document.getElementById('theme-toggle').addEventListener('click', () => {
            const cur = document.documentElement.getAttribute('data-theme');
            const next = cur === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem(THEME_KEY, next); } catch {}
            updateThemeIcon();
        });
    }

    function updateThemeIcon() {
        const cur = document.documentElement.getAttribute('data-theme');
        document.querySelector('.theme-icon').textContent = cur === 'dark' ? '🌙' : '☀️';
    }

    function setupQr() {
        const data = encodeURIComponent(`steam://connect/${cfg.ip}:${cfg.port}`);
        const url = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${data}`;
        document.getElementById('qr-img').src = url;
    }

    function renderFeatures(features) {
        const grid = document.getElementById("features-grid");
        if (!features || features.length === 0) {
            grid.style.display = "none";
            return;
        }
        grid.innerHTML = features.map(f => `
            <div class="feature-card">
                <span class="feature-icon">${escapeHTML(f.icon)}</span>
                <div class="feature-title">${escapeHTML(f.title)}</div>
                <div class="feature-desc">${escapeHTML(f.desc)}</div>
            </div>
        `).join("");
    }

    function renderGallery(gallery) {
        const section = document.getElementById('gallery-section');
        const grid = document.getElementById('gallery-grid');
        if (!gallery || gallery.length === 0) return;
        section.hidden = false;
        grid.innerHTML = gallery.map(src => `
            <div class="gallery-item" data-src="${src}">
                <img src="${src}" alt="" loading="lazy">
            </div>
        `).join("");

        grid.querySelectorAll('.gallery-item').forEach(el => {
            el.addEventListener('click', () => openLightbox(el.dataset.src));
        });

        document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
        document.getElementById('lightbox').addEventListener('click', (e) => {
            if (e.target.id === 'lightbox') closeLightbox();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeLightbox();
        });
    }

    function openLightbox(src) {
        const lb = document.getElementById('lightbox');
        document.getElementById('lightbox-img').src = src;
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        document.getElementById('lightbox').hidden = true;
        document.body.style.overflow = '';
    }

    function renderRules(rules) {
        const section = document.getElementById('rules-section');
        const list = document.getElementById('rules-list');
        if (!rules || rules.length === 0) return;
        section.hidden = false;
        list.innerHTML = rules.map(r => `
            <details class="rule-item">
                <summary>${escapeHTML(r.title)}</summary>
                <div class="rule-text">${escapeHTML(r.text)}</div>
            </details>
        `).join("");
    }

    function renderTeam(team) {
        const section = document.getElementById('team-section');
        const grid = document.getElementById('team-grid');
        if (!team || team.length === 0) return;
        section.hidden = false;
        grid.innerHTML = team.map(t => {
            const initial = (t.name || '?')[0].toUpperCase();
            const avatar = t.avatar
                ? `<img src="${escapeHTML(t.avatar)}" alt="${escapeHTML(t.name)}">`
                : initial;
            return `
                <div class="team-card">
                    <div class="team-avatar">${avatar}</div>
                    <div class="team-name">${escapeHTML(t.name)}</div>
                    <div class="team-role">${escapeHTML(t.role)}</div>
                </div>
            `;
        }).join("");
    }

    function setupLinks() {
        const map = {
            'discord-link': cfg.discord,
            'donate-link': cfg.donate,
            'apply-link': cfg.apply
        };
        Object.entries(map).forEach(([id, url]) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (!url) { el.style.display = 'none'; return; }
            el.href = url;
        });
        const section = document.getElementById('links-section');
        const anyVisible = Object.values(map).some(u => !!u);
        if (!anyVisible) section.style.display = 'none';
    }

    function setupCopyButton() {
        const btn = document.getElementById("copy-btn");
        btn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(`${cfg.ip}:${cfg.port}`);
                btn.textContent = "✓";
                btn.style.color = "var(--green)";
                setTimeout(() => { btn.textContent = "📋"; btn.style.color = ""; }, 1500);
            } catch {
                btn.textContent = "✗";
                setTimeout(() => btn.textContent = "📋", 1500);
            }
        });
    }

    function setupShare() {
        const btn = document.getElementById('share-btn');
        btn.addEventListener('click', async () => {
            const shareData = {
                title: document.getElementById('server-name').textContent || 'Rust Server',
                text: `Залетай на Rust-сервер: ${cfg.ip}:${cfg.port}`,
                url: location.href
            };
            try {
                if (navigator.share) {
                    await navigator.share(shareData);
                } else {
                    await navigator.clipboard.writeText(location.href);
                    btn.textContent = '✓ Скопировано';
                    setTimeout(() => btn.textContent = '📤 Поделиться', 1500);
                }
            } catch {}
        });
    }

    function setupClickSound() {
        const btn = document.getElementById('connect-btn');
        btn.addEventListener('click', () => {
            try {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                const ctx = new Ctx();
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'square';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.08);
                gain.gain.setValueAtTime(0.08, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                osc.start();
                osc.stop(ctx.currentTime + 0.12);
            } catch {}
        });
    }

    async function fetchServerData() {
        if (isFetching) return;
        isFetching = true;
        const url =
            `https://serverstats.cc/api/v1/tools/status` +
            `?game=rust&host=${encodeURIComponent(cfg.ip)}&port=${cfg.port}`;

        const t0 = performance.now();

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 12000);
            let res;
            try { res = await fetch(url, { signal: controller.signal, cache: 'no-store' }); }
            finally { clearTimeout(timeoutId); }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();

            if (!data.ok || !data.online) {
                throw new Error(data.message || "Сервер офлайн");
            }

            const players    = Number(data.players?.online) || 0;
            const maxPlayers = Number(data.players?.max)    || 0;

            // --- Название ---
            document.getElementById("server-name").textContent =
                data.name || cfg.description || "Rust Server";

            // --- Игроки ---
            document.getElementById("players").textContent     = players;
            document.getElementById("max-players").textContent = maxPlayers;

            // --- Карта ---
            document.getElementById("map").textContent = data.map || "—";

            // --- Очередь: ServerStats её не отдаёт ---
            document.getElementById("queue").textContent = "—";

            // --- Прогресс ---
            const pct = maxPlayers > 0
                ? Math.min((players / maxPlayers) * 100, 100)
                : 0;
            document.getElementById("progress").style.width = pct + "%";

            // --- Статус ---
            setStatus("online", "Онлайн");
            hasSuccessfulResponse = true;
            document.getElementById("server-desc").textContent = cfg.description || "Сервер доступен для подключения";

            // --- Ping (замер до API) ---
            const ping = Math.round(performance.now() - t0);
            const pingChip = document.getElementById('ping-chip');
            pingChip.hidden = false;
            pingChip.textContent = `⚡ API ${ping} ms`;

            // --- История онлайна ---
            pushHistory(players);
            renderSparkline();

        } catch (err) {
            console.error("ServerStats API error:", err);
            if (hasSuccessfulResponse) {
                setStatus("loading", "Нет обновления");
            } else {
                setStatus("offline", err.name === "AbortError" ? "Тайм-аут API" : "Нет данных");
                document.getElementById("server-desc").textContent = "Не удалось получить статус сервера. Проверьте адрес и доступность API.";
            }
            document.getElementById('ping-chip').hidden = true;
        } finally {
            isFetching = false;
        }
    }

    function pushHistory(players) {
        let hist = loadHistory();
        const now = Date.now();
        const last = hist[hist.length - 1];
        if (last && now - last.t < HISTORY_STEP_MS) {
            last.p = players;
            last.t = now;
        } else {
            hist.push({ t: now, p: players });
        }
        const cutoff = now - 24 * 3600 * 1000;
        hist = hist.filter(h => h.t >= cutoff);
        if (hist.length > HISTORY_MAX) hist = hist.slice(-HISTORY_MAX);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(hist)); } catch {}
    }

    function loadHistory() {
        try {
            const raw = localStorage.getItem(HISTORY_KEY);
            if (!raw) return [];
            return JSON.parse(raw);
        } catch { return []; }
    }

    function renderSparkline() {
        const hist = loadHistory();
        const wrap = document.getElementById('sparkline');
        const maxEl = document.getElementById('spark-max');

        if (hist.length < 2) {
            wrap.innerHTML = `<span class="sparkline-empty">История появится через пару замеров…</span>`;
            maxEl.textContent = '—';
            return;
        }

        const max = Math.max(...hist.map(h => h.p), 1);
        const W = 300, H = 48, pad = 2;
        const step = (W - pad * 2) / (hist.length - 1);
        const pts = hist.map((h, i) => {
            const x = pad + i * step;
            const y = H - pad - (h.p / max) * (H - pad * 2);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');

        const last = hist[hist.length - 1];
        const lastX = pad + (hist.length - 1) * step;
        const lastY = H - pad - (last.p / max) * (H - pad * 2);

        wrap.innerHTML = `
            <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
                <polyline fill="none" stroke="var(--accent)" stroke-width="2"
                    stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
                <circle cx="${lastX.toFixed(1)}" cy="${lastY.toFixed(1)}" r="3"
                    fill="var(--accent-hi)" />
            </svg>
        `;
        maxEl.textContent = `max ${max}`;
    }

    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>\"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;'
        })[ch]);
    }

    function setStatus(state, text) {
        const badge = document.getElementById("status-badge");
        badge.className = "status-badge " + state;
        document.getElementById("status-text").textContent = text;
    }

    function updateWipe() {
        const now = new Date();
        const target = new Date();
        target.setUTCHours(cfg.wipeHour, 0, 0, 0);

        let daysUntil = cfg.wipeDay - target.getUTCDay();
        if (daysUntil < 0) daysUntil += 7;
        if (daysUntil === 0 && now >= target) daysUntil = 7;
        target.setUTCDate(target.getUTCDate() + daysUntil);

        const diff = target - now;
        const days = Math.floor(diff / 86_400_000);
        const hours = Math.floor((diff % 86_400_000) / 3_600_000);
        const mins = Math.floor((diff % 3_600_000) / 60_000);

        document.getElementById("wipe-timer").textContent =
            `${days}д ${hours}ч ${mins}м`;

        if (cfg.lastWipeDate && cfg.wipeCycleDays) {
            const lastWipe = new Date(cfg.lastWipeDate);
            const cycleDay = Math.floor((now - lastWipe) / 86_400_000) + 1;
            if (cycleDay >= 1) {
                document.getElementById("wipe-since").textContent =
                    `📅 День ${cycleDay} из ${cfg.wipeCycleDays}`;
            }
        }
    }

    function showError(title, message) {
        document.getElementById("server-name").textContent = title;
        document.getElementById("server-desc").textContent = message;
        setStatus("offline", "Ошибка");
    }
})();
