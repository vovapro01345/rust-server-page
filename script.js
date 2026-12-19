(() => {
  "use strict";

  const cfg = window.SERVER_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const historyKey = "rust-page-history:" + (cfg.ip || "server");
  const historyWindow = 24 * 60 * 60 * 1000;
  const sampleInterval = 10 * 60 * 1000;
  let fetching = false;
  let lastStatus = null;

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);

  function safeUrl(value) {
    try {
      const url = new URL(value, location.href);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  }

  function init() {
    if (!cfg.ip || !cfg.port) {
      setStatus("offline", "НЕ НАСТРОЕНО");
      $("server-name").textContent = "Настрой config.js";
      $("server-desc").textContent = "Укажи адрес и порт сервера.";
      return;
    }

    $("server-address").textContent = cfg.ip + ":" + cfg.port;
    $("connect-btn").href = "steam://connect/" + cfg.ip + ":" + cfg.port;
    $("hero-badge").textContent = cfg.badge || "COMMUNITY SERVER";
    $("server-name").textContent = cfg.serverName || cfg.description || "Rust Server";
    $("server-desc").textContent = cfg.description || "Страница игрового сервера.";
    setupTheme();
    setupCopy();
    setupLinks();
    setupGallery();
    setupMap();
    setupWipeHistory();
    setupEvents();
    setupRules();
    setupTeam();
    setupLightbox();
    renderHistory();
    updateStatus();
    window.setInterval(() => {
      if (document.visibilityState === "visible") updateStatus();
    }, Math.max(60, Number(cfg.refreshInterval) || 60) * 1000);

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function setupTheme() {
    let saved = "";
    try { saved = localStorage.getItem("rust-page-theme") || ""; } catch {}
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
    $("theme-toggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("rust-page-theme", next); } catch {}
    });
  }

  async function setupCopy() {
    $("copy-btn").addEventListener("click", async () => {
      const value = cfg.ip + ":" + cfg.port;
      try {
        await navigator.clipboard.writeText(value);
        $("copy-btn").textContent = "СКОПИРОВАНО";
      } catch {
        $("copy-btn").textContent = value;
      }
      window.setTimeout(() => { $("copy-btn").textContent = "КОПИРОВАТЬ IP"; }, 1600);
    });
  }

  function setupLinks() {
    const links = [
      ["discord-link", cfg.discord],
      ["donate-link", cfg.donate],
      ["apply-link", cfg.apply]
    ];
    let visible = 0;
    for (const [id, value] of links) {
      const el = $(id);
      const url = safeUrl(value);
      if (!url) { el.hidden = true; continue; }
      el.href = url;
      visible++;
    }
    $("links-section").hidden = visible === 0;
  }

  function setupMap() {
    const frame = $("map-frame");
    const seed = Number(cfg.mapSeed) || 0;
    const size = Number(cfg.mapSize) || 0;
    $("map-seed").textContent = seed ? String(seed) : "НЕИЗВЕСТЕН";
    $("map-size").textContent = size ? size + " м" : "—";

    const image = safeUrl(cfg.mapImageUrl);
    if (image) {
      frame.innerHTML = '<div class="map-canvas"><img class="map-image" src="' + escapeHTML(image) + '" alt="Карта Rust" loading="lazy"><div class="map-overlay" id="map-overlay"></div></div>';
      const overlay = $("map-overlay");
      const zones = Array.isArray(cfg.mapZones) ? cfg.mapZones : [];
      const markers = Array.isArray(cfg.mapMarkers) ? cfg.mapMarkers : [];
      const toX = (value) => Math.max(0, Math.min(100, (Number(value) / size + 0.5) * 100));
      const toY = (value) => Math.max(0, Math.min(100, (0.5 - Number(value) / size) * 100));

      zones.forEach((zone) => {
        if (!size || !Number.isFinite(Number(zone.x)) || !Number.isFinite(Number(zone.z))) return;
        const diameter = Math.max(1, Math.min(100, (Number(zone.radius || 100) * 2 / size) * 100));
        const el = document.createElement("span");
        el.className = "map-zone" + (zone.type ? " " + String(zone.type).replace(/[^a-z0-9_-]/gi, "") : "");
        el.style.left = toX(zone.x) + "%";
        el.style.top = toY(zone.z) + "%";
        el.style.width = diameter + "%";
        el.style.aspectRatio = "1";
        el.title = zone.name || "Зона";
        overlay.appendChild(el);
      });

      markers.forEach((marker) => {
        if (!size || !Number.isFinite(Number(marker.x)) || !Number.isFinite(Number(marker.z))) return;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "map-marker";
        el.style.left = toX(marker.x) + "%";
        el.style.top = toY(marker.z) + "%";
        el.title = marker.name || "Метка";
        el.setAttribute("aria-label", marker.name || "Метка на карте");
        el.addEventListener("click", () => {
          $("map-selection").textContent = (marker.name || "Метка") + " · X: " + marker.x + " · Z: " + marker.z + (marker.description ? " · " + marker.description : "");
        });
        overlay.appendChild(el);
      });
      $("map-selection").textContent = markers.length + " меток · " + zones.length + " зон. Нажми на метку для координат.";
    } else {
      $("map-selection").textContent = "Для интерактивных меток добавь карту в mapImageUrl, затем заполни mapMarkers и mapZones.";
    }

    if (seed > 0 && size > 0) {
      const mapUrl = "https://rustmaps.com/map/" + encodeURIComponent(size + "_" + seed);
      $("map-open").href = mapUrl;
      $("map-open").hidden = false;
    }
  }

  function setupGallery() {
    const grid = $("gallery-grid");
    const gallery = Array.isArray(cfg.gallery) ? cfg.gallery : [];
    if (!gallery.length) return;
    grid.innerHTML = gallery.map((item, index) => {
      const src = safeUrl(typeof item === "string" ? item : item.src);
      if (!src) return "";
      const title = typeof item === "string" ? "Скриншот " + (index + 1) : (item.title || "Скриншот " + (index + 1));
      return '<button class="gallery-item" type="button" data-src="' + escapeHTML(src) + '" aria-label="Открыть ' + escapeHTML(title) + '">' +
        '<img src="' + escapeHTML(src) + '" alt="' + escapeHTML(title) + '" loading="lazy"><span>' + escapeHTML(title) + '</span></button>';
    }).join("");
    grid.querySelectorAll(".gallery-item").forEach((button) => {
      button.addEventListener("click", () => openLightbox(button.dataset.src));
    });
  }

  function setupLightbox() {
    $("lightbox-close").addEventListener("click", closeLightbox);
    $("lightbox").addEventListener("click", (event) => {
      if (event.target === $("lightbox")) closeLightbox();
    });
    $("lightbox-img").addEventListener("click", (event) => event.stopPropagation());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !$("lightbox").hidden) closeLightbox();
    });
  }

  function openLightbox(src) {
    $("lightbox-img").src = src;
    $("lightbox").hidden = false;
    document.body.classList.add("lightbox-open");
    $("lightbox-close").focus();
  }

  function closeLightbox() {
    $("lightbox").hidden = true;
    $("lightbox-img").removeAttribute("src");
    document.body.classList.remove("lightbox-open");
  }

  function setupWipeHistory() {
    const host = $("wipe-history");
    const entries = Array.isArray(cfg.wipeHistory) ? cfg.wipeHistory.slice() : [];
    entries.sort((a, b) => new Date(b.date) - new Date(a.date));
    if (!entries.length) {
      host.innerHTML = '<p class="muted">История пока не заполнена. Добавь реальные даты вайпов в <code>config.js</code>.</p>';
      return;
    }
    host.innerHTML = entries.map((entry) => {
      const date = new Date(entry.date);
      const dateText = Number.isNaN(date.getTime()) ? "Дата не указана" :
        new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
      return '<div class="data-row"><span class="data-marker"></span><div><strong>' + escapeHTML(entry.label || "Вайп") +
        '</strong><small>' + escapeHTML(dateText) + (entry.note ? " · " + escapeHTML(entry.note) : "") + '</small></div></div>';
    }).join("");
  }

  function setupEvents() {
    const host = $("events-list");
    const events = Array.isArray(cfg.events) ? cfg.events : [];
    if (!events.length) {
      host.innerHTML = '<p class="muted">Список событий не настроен.</p>';
      return;
    }
    host.innerHTML = events.map((event) =>
      '<div class="event-row"><span class="event-marker"></span><div><strong>' + escapeHTML(event.name) +
      '</strong><small>' + escapeHTML(event.description || "Игровое событие Rust") + '</small></div><span class="event-state">В МИРЕ</span></div>'
    ).join("");
  }

  function setupRules() {
    const rules = Array.isArray(cfg.rules) ? cfg.rules : [];
    if (!rules.length) return;
    $("rules-section").hidden = false;
    $("rules-list").innerHTML = rules.map((rule) =>
      '<details class="rule-item"><summary>' + escapeHTML(rule.title) + '</summary><p>' + escapeHTML(rule.text) + '</p></details>'
    ).join("");
  }

  function setupTeam() {
    const team = Array.isArray(cfg.team) ? cfg.team : [];
    if (!team.length) return;
    $("team-section").hidden = false;
    $("team-grid").innerHTML = team.map((member) => {
      const avatar = safeUrl(member.avatar);
      return '<div class="panel team-card">' +
        (avatar ? '<img src="' + escapeHTML(avatar) + '" alt="" loading="lazy">' : '<span class="team-initial">' + escapeHTML((member.name || "?").slice(0, 1)) + '</span>') +
        '<strong>' + escapeHTML(member.name) + '</strong><small>' + escapeHTML(member.role) + '</small></div>';
    }).join("");
  }

  async function updateStatus() {
    if (fetching) return;
    fetching = true;

    const url = new URL("https://serverstats.cc/api/v1/tools/status");
    url.search = new URLSearchParams({
      game: "rust",
      host: cfg.ip,
      port: String(cfg.port)
    }).toString();

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    const started = performance.now();

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: { "Accept": "*/*" },
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error("ServerStats HTTP " + response.status);
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new Error("ServerStats вернул невалидный JSON");
      }

      // Некоторые версии API оборачивают полезные данные в поле data.
      const data = payload && payload.data && typeof payload.data === "object"
        ? payload.data
        : payload;

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Неожиданный формат ответа ServerStats");
      }
      if (payload.ok === false || payload.success === false || data.ok === false || data.success === false) {
        throw new Error(payload.message || data.message || data.error || "ServerStats сообщил об ошибке");
      }

      const players = data.players && typeof data.players === "object" ? data.players : {};
      const server = data.server && typeof data.server === "object" ? data.server : {};
      const firstDefined = (...values) => values.find((value) => value !== undefined && value !== null);
      const toNumber = (value) => {
        if (value === undefined || value === null || value === "") return null;
        const number = Number(value);
        return Number.isFinite(number) && number >= 0 ? number : null;
      };

      const onlineValue = firstDefined(data.online, data.is_online, server.online);
      const statusValue = String(firstDefined(data.status, server.status, "")).toLowerCase();
      let online;
      if (typeof onlineValue === "boolean") {
        online = onlineValue;
      } else if (["online", "up", "running"].includes(statusValue)) {
        online = true;
      } else if (["offline", "down", "stopped"].includes(statusValue)) {
        online = false;
      } else {
        throw new Error("В ответе ServerStats нет понятного статуса сервера");
      }

      const current = toNumber(firstDefined(
        players.online, players.current, players.count,
        data.players_online, data.player_count, data.onlinePlayers
      ));
      const maximum = toNumber(firstDefined(
        players.max, players.maximum, players.limit,
        data.max_players, data.player_max, data.maxPlayers
      ));
      const queue = firstDefined(players.queue, data.queue, server.queue);
      const map = firstDefined(data.map, server.map, data.level);
      const serverName = firstDefined(data.name, server.name, cfg.serverName, cfg.description, "Rust Server");

      $("server-name").textContent = String(serverName);
      $("players").textContent = online ? String(current ?? 0) : "0";
      $("max-players").textContent = maximum === null ? "—" : String(maximum);
      $("map-name").textContent = map ? String(map) : "—";
      $("queue").textContent = queue === undefined || queue === null ? "—" : String(queue);
      $("chart-current").textContent = online ? String(current ?? 0) : "0";
      $("progress").style.width = maximum ? Math.min(100, (current ?? 0) / maximum * 100) + "%" : "0%";
      $("api-latency").textContent = "API " + Math.round(performance.now() - started) + " MS";
      $("server-desc").textContent = cfg.description || "Сервер доступен для подключения.";

      setStatus(online ? "online" : "offline", online ? "ОНЛАЙН" : "ОФЛАЙН");
      if (current !== null || !online) saveSample(online ? (current ?? 0) : 0);

      lastStatus = {
        online,
        current: current ?? 0,
        maximum,
        map: map ? String(map) : ""
      };
      renderHistory();
    } catch (error) {
      console.warn("Не удалось получить статус сервера:", error);
      $("api-latency").textContent = error.name === "AbortError" ? "ТАЙМ-АУТ API" : "API НЕДОСТУПЕН";
      if (lastStatus) {
        setStatus("stale", "НЕТ ОБНОВЛЕНИЯ");
      } else {
        setStatus("offline", error.name === "AbortError" ? "ТАЙМ-АУТ API" : "НЕТ ДАННЫХ");
      }
    } finally {
      window.clearTimeout(timeout);
      fetching = false;
    }
  }

  function setStatus(state, label) {
    $("status-text").textContent = label;
    $("header-status").textContent = label;
    $("status-dot").className = "status-dot " + state;
    $("live-dot").className = state;
  }

  function loadSamples() {
    try {
      const parsed = JSON.parse(localStorage.getItem(historyKey) || "[]");
      if (!Array.isArray(parsed)) return [];
      const cutoff = Date.now() - historyWindow;
      return parsed.filter((sample) => Number.isFinite(sample.t) && Number.isFinite(sample.p) && sample.t >= cutoff);
    } catch { return []; }
  }

  function saveSample(players) {
    const samples = loadSamples();
    const now = Date.now();
    const last = samples[samples.length - 1];
    if (last && now - last.t < sampleInterval) {
      last.t = now;
      last.p = players;
    } else {
      samples.push({ t: now, p: players });
    }
    try { localStorage.setItem(historyKey, JSON.stringify(samples)); } catch {}
  }

  function renderHistory() {
    const samples = loadSamples();
    const host = $("online-chart");
    const peak = samples.reduce((max, sample) => Math.max(max, sample.p), 0);
    $("chart-peak").textContent = "ПИК: " + (samples.length ? peak : "—");
    if (samples.length < 2) {
      host.innerHTML = '<p class="muted">График заполнится после нескольких проверок. Данные не отправляются на отдельный сервер.</p>';
      return;
    }
    const width = 720, height = 150, pad = 10;
    const max = Math.max(1, peak);
    const points = samples.map((sample, index) => {
      const x = pad + index / (samples.length - 1) * (width - pad * 2);
      const y = height - pad - sample.p / max * (height - pad * 2);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    const area = pad + "," + (height - pad) + " " + points + " " + (width - pad) + "," + (height - pad);
    host.innerHTML = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="График количества игроков за 24 часа" preserveAspectRatio="none">' +
      '<defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d65b34" stop-opacity=".42"/><stop offset="1" stop-color="#d65b34" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="' + area + '" fill="url(#chart-fill)"/><polyline points="' + points + '" fill="none" stroke="#e56b40" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  init();
})();
