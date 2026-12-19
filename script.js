(() => {
  "use strict";

  const cfg = window.SERVER_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const baseConfig = JSON.parse(JSON.stringify(cfg));
  const historyWindow = 24 * 60 * 60 * 1000;
  const uptimeWindow = 24 * 60 * 60 * 1000;
  const activeServerIdKey = "rust-page-active-server";
  const configOverrideKey = "rust-page-config-override";
  let activeServerId = "";
  let wipeCountdownInterval = null;
  const sampleInterval = 10 * 60 * 1000;
  let activeRequestController = null;
  let requestSequence = 0;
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

  function setupBranding() {
    const branding = cfg.branding && typeof cfg.branding === "object" ? cfg.branding : {};
    const validColor = (value) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
    if (validColor(branding.accent)) document.documentElement.style.setProperty("--accent", branding.accent);
    if (validColor(branding.accentLight)) document.documentElement.style.setProperty("--accent2", branding.accentLight);
    if (typeof branding.pageTitle === "string" && branding.pageTitle.trim()) {
      document.title = branding.pageTitle.trim();
    }
    const logo = safeUrl(branding.logoUrl);
    if (logo) $("brand-logo").src = logo;
  }

  function setupSections() {
    const visibility = cfg.sections && typeof cfg.sections === "object" ? cfg.sections : {};
    const sectionIds = {
      status: "status-section", map: "map-section", gallery: "gallery-section",
      wipe: "wipe-section", events: "events-section", leaderboard: "leaderboard-section",
      news: "news-section", uptime: "uptime-section", rules: "rules-section",
      team: "team-section", editor: "admin-section", links: "links-section"
    };

    Object.entries(sectionIds).forEach(([key, id]) => {
      const element = $(id);
      if (element && visibility[key] === false) element.hidden = true;
    });

    const wipeGroup = $("wipe-events-block");
    if ($("wipe-section").hidden && $("events-section").hidden) wipeGroup.hidden = true;
    const communityGroup = $("community-block");
    if ($("leaderboard-section").hidden && $("news-section").hidden) communityGroup.hidden = true;

    const main = document.querySelector("main");
    const sections = Array.from(main.children).filter((element) => element.dataset.sectionKey);
    const byKey = new Map(sections.map((element) => [element.dataset.sectionKey, element]));
    const requestedOrder = Array.isArray(cfg.sectionOrder) ? cfg.sectionOrder : [];
    const ordered = [];
    requestedOrder.forEach((key) => {
      const element = byKey.get(String(key));
      if (element && !ordered.includes(element)) ordered.push(element);
    });
    sections.forEach((element) => {
      if (!ordered.includes(element)) ordered.push(element);
    });
    ordered.forEach((element) => main.appendChild(element));
  }

  function init() {
    // Локальный override должен применяться до проверки адреса сервера:
    // это позволяет восстановить страницу даже при пустом базовом config.js.
    applyLocalConfigOverride();
    setupServerSelector();
    $("server-address").textContent = cfg.ip && cfg.port ? cfg.ip + ":" + cfg.port : "НЕ НАСТРОЕНО";
    $("connect-btn").href = cfg.ip && cfg.port ? "steam://connect/" + cfg.ip + ":" + cfg.port : "#";
    $("hero-badge").textContent = cfg.badge || "COMMUNITY SERVER";
    $("server-name").textContent = cfg.serverName || cfg.description || "Rust Server";
    $("server-desc").textContent = cfg.description || "Страница игрового сервера.";
    setupBranding();
    setupTheme();
    setupCopy();
    setupLinks();
    setupGallery();
    setupMap();
    setupWipeHistory();
    setupWipeCountdown();
    setupLeaderboard();
    setupNews();
    setupUptime();
    setupAdminPanel();
    setupEvents();
    setupRules();
    setupTeam();
    setupLightbox();
    setupSections();
    setupManualRefresh();
    renderHistory();
    lastStatus = loadCachedStatus();
    restoreCachedStatus();
    updateStatus();
    window.setInterval(() => {
      if (document.visibilityState === "visible") updateStatus();
    }, Math.max(60, Number(cfg.refreshInterval) || 60) * 1000);

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function applyLocalConfigOverride() {
    try {
      const raw = localStorage.getItem(configOverrideKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        Object.keys(cfg).forEach((key) => delete cfg[key]);
        Object.assign(cfg, parsed);
      }
    } catch (error) {
      console.warn("Локальная конфигурация повреждена:", error);
    }
  }

  function getServers() {
    if (Array.isArray(cfg.servers) && cfg.servers.length) return cfg.servers;
    return [{ id: "default", name: cfg.serverName || "Rust Server", ip: cfg.ip, port: cfg.port, description: cfg.description }];
  }

  function setupServerSelector() {
    const select = $("server-select");
    const servers = getServers().filter((server) => server && server.ip && server.port);
    if (!servers.length) return;
    try { activeServerId = localStorage.getItem(activeServerIdKey) || ""; } catch {}
    let active = servers.find((server) => server.id === activeServerId) || servers[0];
    activeServerId = String(active.id || "default");
    Object.assign(cfg, {
      ip: active.ip,
      port: active.port,
      serverName: active.name || active.serverName || cfg.serverName,
      description: active.description || cfg.description,
      nextWipeAt: active.wipeAt || cfg.nextWipeAt,
      statusProvider: active.statusProvider || (active.gameMonitoringId ? "gamemonitoring" : (active.rustServersId ? "rust-servers" : (baseConfig.statusProvider || (baseConfig.gameMonitoringId ? "gamemonitoring" : (baseConfig.rustServersId ? "rust-servers" : "serverstats"))))),
      gameMonitoringId: active.gameMonitoringId || baseConfig.gameMonitoringId || "",
      rustServersId: active.rustServersId || baseConfig.rustServersId || ""
    });
    if (servers.length < 2) return;
    select.hidden = false;
    select.innerHTML = servers.map((server) =>
      '<option value="' + escapeHTML(server.id) + '">' + escapeHTML(server.name || server.ip) + '</option>'
    ).join("");
    select.value = activeServerId;
    select.addEventListener("change", () => {
      const next = servers.find((server) => String(server.id) === select.value);
      if (!next) return;
      activeServerId = String(next.id);
      try { localStorage.setItem(activeServerIdKey, activeServerId); } catch {}
      Object.assign(cfg, {
        ip: next.ip, port: next.port,
        serverName: next.name || next.serverName || "Rust Server",
        description: next.description || "",
        nextWipeAt: next.wipeAt || baseConfig.nextWipeAt || "",
        statusProvider: next.statusProvider || (next.gameMonitoringId ? "gamemonitoring" : (next.rustServersId ? "rust-servers" : (baseConfig.statusProvider || (baseConfig.gameMonitoringId ? "gamemonitoring" : (baseConfig.rustServersId ? "rust-servers" : "serverstats"))))),
        gameMonitoringId: next.gameMonitoringId || baseConfig.gameMonitoringId || "",
        rustServersId: next.rustServersId || baseConfig.rustServersId || ""
      });
      if (activeRequestController) activeRequestController.abort();
      requestSequence++;
      lastStatus = loadCachedStatus();
      $("server-name").textContent = cfg.serverName;
      $("server-desc").textContent = cfg.description;
      $("server-address").textContent = cfg.ip + ":" + cfg.port;
      $("connect-btn").href = "steam://connect/" + cfg.ip + ":" + cfg.port;
      $("hero-badge").textContent = cfg.badge || "COMMUNITY SERVER";
      restoreCachedStatus();
      setupWipeCountdown();
      updateStatus();
      renderHistory();
      renderUptime();
    });
  }

  function statusCacheKey() {
    return "rust-page-status:" + String(cfg.ip || "server") + ":" + String(cfg.port || "");
  }

  function loadCachedStatus() {
    try {
      const cached = JSON.parse(localStorage.getItem(statusCacheKey()) || "null");
      if (!cached || typeof cached !== "object" || !Number.isFinite(cached.checkedAt)) return null;
      // Не показываем устаревшие данные бесконечно.
      if (Date.now() - cached.checkedAt > 7 * 24 * 60 * 60 * 1000) return null;
      return cached;
    } catch {
      return null;
    }
  }

  function storeCachedStatus(status) {
    try { localStorage.setItem(statusCacheKey(), JSON.stringify(status)); } catch {}
  }

  function restoreCachedStatus() {
    if (!lastStatus) return;
    $("players").textContent = lastStatus.online ? String(lastStatus.current ?? 0) : "0";
    $("max-players").textContent = lastStatus.maximum === null || lastStatus.maximum === undefined ? "—" : String(lastStatus.maximum);
    $("map-name").textContent = lastStatus.map || "—";
    $("chart-current").textContent = lastStatus.online ? String(lastStatus.current ?? 0) : "0";
    $("progress").style.width = lastStatus.maximum ? Math.min(100, (lastStatus.current ?? 0) / lastStatus.maximum * 100) + "%" : "0%";
    setStatus("stale", "СОХРАНЁННЫЕ ДАННЫЕ");
    $("api-latency").textContent = "ПОСЛЕДНИЙ ОТКЛИК";
    const checkedAt = new Date(lastStatus.checkedAt);
    $("last-checked").textContent = "Последняя проверка: " + new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" }).format(checkedAt);
  }

  function setupWipeCountdown() {
    if (wipeCountdownInterval !== null) window.clearInterval(wipeCountdownInterval);
    wipeCountdownInterval = null;
    const targetValue = cfg.nextWipeAt || "";
    const target = targetValue ? new Date(targetValue).getTime() : NaN;
    const timer = $("wipe-timer");
    const date = $("wipe-date");
    if (!Number.isFinite(target)) {
      timer.textContent = "НЕ УКАЗАН";
      date.textContent = "Добавь nextWipeAt в config.js";
      return;
    }
    date.textContent = new Intl.DateTimeFormat("ru-RU", {
      dateStyle: "long", timeStyle: "short"
    }).format(new Date(target));
    const tick = () => {
      const left = target - Date.now();
      if (left <= 0) {
        timer.textContent = "ВАЙП НАСТУПИЛ";
        return;
      }
      const days = Math.floor(left / 86400000);
      const hours = Math.floor(left / 3600000) % 24;
      const minutes = Math.floor(left / 60000) % 60;
      const seconds = Math.floor(left / 1000) % 60;
      timer.textContent = days + "д " + hours + "ч " + minutes + "м " + seconds + "с";
    };
    tick();
    wipeCountdownInterval = window.setInterval(tick, 1000);
  }

  function setupLeaderboard() {
    const host = $("leaderboard-list");
    const rows = Array.isArray(cfg.leaderboard) ? cfg.leaderboard.slice(0, 100) : [];
    rows.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
    if (!rows.length) {
      host.innerHTML = '<p class="muted">Добавь игроков в массив leaderboard в config.js.</p>';
      return;
    }
    host.innerHTML = rows.map((player, index) =>
      '<div class="data-row leaderboard-row"><span class="leader-rank">#' + (index + 1) + '</span><div><strong>' +
      escapeHTML(player.name || "Игрок") + '</strong><small>' + escapeHTML(player.metric || "Очки") +
      '</small></div><b>' + escapeHTML(player.score ?? 0) + '</b></div>'
    ).join("");
  }

  function setupNews() {
    const host = $("news-list");
    const items = Array.isArray(cfg.news) ? cfg.news.slice(0, 30) : [];
    if (!items.length) {
      host.innerHTML = '<p class="muted">Добавь публикации в массив news в config.js.</p>';
      return;
    }
    items.sort((a, b) => {
      const dateA = Date.parse(a.date || "") || 0;
      const dateB = Date.parse(b.date || "") || 0;
      return dateB - dateA;
    });
    host.innerHTML = items.map((item) => {
      const url = safeUrl(item.url);
      const title = escapeHTML(item.title || "Новость");
      const heading = url ? '<a href="' + escapeHTML(url) + '" target="_blank" rel="noopener">' + title + '</a>' : title;
      return '<div class="news-row"><div><strong>' + heading + '</strong><small>' +
        escapeHTML(item.date || "") + '</small><p>' + escapeHTML(item.text || "") + '</p></div></div>';
    }).join("");
  }

  function uptimeKey() {
    return "rust-page-uptime:" + String(cfg.ip || "server") + ":" + String(cfg.port || "");
  }

  function loadUptime() {
    try {
      const entries = JSON.parse(localStorage.getItem(uptimeKey()) || "[]");
      if (!Array.isArray(entries)) return [];
      const cutoff = Date.now() - uptimeWindow;
      return entries.filter((entry) => Number.isFinite(entry.t) && entry.t >= cutoff && typeof entry.ok === "boolean");
    } catch { return []; }
  }

  function saveUptime(ok, latency) {
    const entries = loadUptime();
    entries.push({ t: Date.now(), ok, latency: Number.isFinite(latency) ? latency : null });
    const cutoff = Date.now() - uptimeWindow;
    const recent = entries.filter((entry) => entry.t >= cutoff).slice(-500);
    try { localStorage.setItem(uptimeKey(), JSON.stringify(recent)); } catch {}
    renderUptime();
  }

  function setupUptime() { renderUptime(); }

  function renderUptime() {
    const entries = loadUptime();
    const successes = entries.filter((entry) => entry.ok);
    const percent = entries.length ? successes.length / entries.length * 100 : null;
    const latencies = successes.map((entry) => entry.latency).filter(Number.isFinite);
    const average = latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null;
    $("uptime-percent").textContent = percent === null ? "—" : percent.toFixed(1) + "%";
    $("uptime-latency").textContent = average === null ? "—" : average + " ms";
    $("uptime-checks").textContent = String(entries.length);
  }

  function setupAdminPanel() {
    const panel = $("admin-panel");
    const editor = $("config-editor");
    const message = $("admin-message");
    const validateConfig = (raw) => {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Корнем должен быть JSON-объект.");
      }
      const validServer = (server) => server &&
        typeof server.ip === "string" && server.ip.trim() &&
        Number.isInteger(Number(server.port)) && Number(server.port) > 0 && Number(server.port) <= 65535;
      const hasDefaultServer = validServer(parsed);
      const hasServerList = Array.isArray(parsed.servers) && parsed.servers.some(validServer);
      if (!hasDefaultServer && !hasServerList) {
        throw new Error("Укажи ip и port или добавь хотя бы один корректный сервер в servers[].");
      }
      if (parsed.refreshInterval !== undefined &&
          (!Number.isFinite(Number(parsed.refreshInterval)) || Number(parsed.refreshInterval) < 60)) {
        throw new Error("refreshInterval должен быть не меньше 60 секунд.");
      }
      return parsed;
    };
    const getExportConfig = () => {
      const exported = validateConfig(editor.value);
      return "window.SERVER_CONFIG = " + JSON.stringify(exported, null, 2) + ";\n";
    };
    $("admin-toggle").addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      $("admin-toggle").setAttribute("aria-expanded", String(!panel.hidden));
      $("admin-toggle").textContent = panel.hidden ? "ОТКРЫТЬ РЕДАКТОР" : "ЗАКРЫТЬ РЕДАКТОР";
      if (!panel.hidden) {
        editor.value = JSON.stringify(cfg, null, 2);
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    $("admin-apply").addEventListener("click", () => {
      try {
        const parsed = validateConfig(editor.value);
        localStorage.setItem(configOverrideKey, JSON.stringify(parsed));
        message.textContent = "Локальная конфигурация сохранена. Перезагружаем страницу…";
        window.location.reload();
      } catch (error) {
        message.textContent = "Ошибка: " + error.message;
      }
    });
    const downloadText = (content, filename, mimeType) => {
      const blob = new Blob([content], { type: mimeType });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    $("admin-download").addEventListener("click", () => {
      try {
        downloadText(getExportConfig(), "config.js", "text/javascript;charset=utf-8");
        message.textContent = "Файл config.js подготовлен.";
      } catch (error) {
        message.textContent = "Ошибка конфигурации: " + error.message;
      }
    });
    $("admin-download-json").addEventListener("click", () => {
      try {
        const parsed = validateConfig(editor.value);
        downloadText(JSON.stringify(parsed, null, 2) + "\n", "config.json", "application/json;charset=utf-8");
        message.textContent = "Файл config.json подготовлен.";
      } catch (error) {
        message.textContent = "Ошибка конфигурации: " + error.message;
      }
    });
    const importInput = $("admin-import");
    $("admin-import-trigger").addEventListener("click", () => importInput.click());
    importInput.addEventListener("change", async () => {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      try {
        const parsed = validateConfig(await file.text());
        editor.value = JSON.stringify(parsed, null, 2);
        message.textContent = "Конфигурация загружена в редактор. Нажми «Применить локально» или скачай файл.";
      } catch (error) {
        message.textContent = "Не удалось импортировать файл: " + error.message;
      } finally {
        importInput.value = "";
      }
    });
    $("admin-reset").addEventListener("click", () => {
      try { localStorage.removeItem(configOverrideKey); } catch {}
      message.textContent = "Локальные изменения удалены. Перезагружаем страницу…";
      window.location.reload();
    });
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
      frame.innerHTML = '<div class="map-canvas"><img class="map-image" src="' + escapeHTML(image) + '" alt="Карта Rust" loading="lazy"><div class="map-overlay" id="map-overlay"></div></div>' +
        '<div class="map-controls" role="group" aria-label="Управление масштабом карты">' +
        '<button type="button" data-map-zoom="in" aria-label="Увеличить карту" title="Увеличить">+</button>' +
        '<button type="button" data-map-zoom="out" aria-label="Уменьшить карту" title="Уменьшить">−</button>' +
        '<button type="button" data-map-zoom="reset" aria-label="Сбросить масштаб" title="Сбросить">↺</button>' +
        '<select data-map-filter aria-label="Фильтр меток"><option value="all">ВСЁ</option></select></div>';
      const canvas = frame.querySelector(".map-canvas");
      let mapScale = 1, mapX = 0, mapY = 0, drag = null;
      const applyMapTransform = () => {
        const maxX = canvas.offsetWidth * (mapScale - 1) / 2;
        const maxY = canvas.offsetHeight * (mapScale - 1) / 2;
        mapX = Math.max(-maxX, Math.min(maxX, mapX));
        mapY = Math.max(-maxY, Math.min(maxY, mapY));
        canvas.style.transform = "translate(" + mapX + "px," + mapY + "px) scale(" + mapScale + ")";
      };
      frame.querySelectorAll("[data-map-zoom]").forEach((button) => {
        button.addEventListener("click", () => {
          const action = button.dataset.mapZoom;
          if (action === "reset") { mapScale = 1; mapX = 0; mapY = 0; }
          else mapScale = Math.max(1, Math.min(4, mapScale + (action === "in" ? 0.25 : -0.25)));
          if (mapScale === 1) { mapX = 0; mapY = 0; }
          applyMapTransform();
        });
      });
      frame.addEventListener("pointerdown", (event) => {
        if (mapScale <= 1 || event.target.closest(".map-controls") || event.target.closest(".map-marker")) return;
        drag = { x: event.clientX, y: event.clientY, mapX, mapY };
        frame.setPointerCapture(event.pointerId);
      });
      frame.addEventListener("pointermove", (event) => {
        if (!drag) return;
        mapX = drag.mapX + event.clientX - drag.x;
        mapY = drag.mapY + event.clientY - drag.y;
        applyMapTransform();
      });
      const stopMapDrag = () => { drag = null; };
      frame.addEventListener("pointerup", stopMapDrag);
      frame.addEventListener("pointercancel", stopMapDrag);
      frame.addEventListener("wheel", (event) => {
        event.preventDefault();
        mapScale = Math.max(1, Math.min(4, mapScale + (event.deltaY < 0 ? 0.15 : -0.15)));
        if (mapScale === 1) { mapX = 0; mapY = 0; }
        applyMapTransform();
      }, { passive: false });
      const overlay = $("map-overlay");
      const zones = Array.isArray(cfg.mapZones) ? cfg.mapZones : [];
      const markers = Array.isArray(cfg.mapMarkers) ? cfg.mapMarkers : [];
      const filter = frame.querySelector("[data-map-filter]");
      const categories = [...new Set([
        ...markers.map((marker) => String(marker.category || "other")),
        ...zones.map((zone) => String(zone.type || "other"))
      ])];
      filter.innerHTML = '<option value="all">ВСЁ</option>' + categories.map((category) =>
        '<option value="' + escapeHTML(category) + '">' + escapeHTML(category.toUpperCase()) + '</option>'
      ).join("");
      filter.addEventListener("change", () => {
        overlay.querySelectorAll(".map-marker,.map-zone").forEach((item) => {
          item.hidden = filter.value !== "all" && item.dataset.category !== filter.value;
        });
      });
      const toX = (value) => Math.max(0, Math.min(100, (Number(value) / size + 0.5) * 100));
      const toY = (value) => Math.max(0, Math.min(100, (0.5 - Number(value) / size) * 100));

      zones.forEach((zone) => {
        if (!size || !Number.isFinite(Number(zone.x)) || !Number.isFinite(Number(zone.z))) return;
        const diameter = Math.max(1, Math.min(100, (Number(zone.radius || 100) * 2 / size) * 100));
        const el = document.createElement("span");
        el.className = "map-zone" + (zone.type ? " " + String(zone.type).replace(/[^a-z0-9_-]/gi, "") : "");
        el.dataset.category = String(zone.type || "other");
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
        el.dataset.category = String(marker.category || "other");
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
      '</strong><small>' + escapeHTML(event.description || "Игровое событие Rust") + '</small></div><span class="event-state">СПРАВКА</span></div>'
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
    if (!cfg.ip || !cfg.port) {
      setStatus("unknown", "НЕ НАСТРОЕНО");
      $("api-latency").textContent = "API —";
      $("last-checked").textContent = "Укажи ip и port в config.js";
      return;
    }

    // Каждый запрос привязан к конкретному серверу и номеру поколения.
    // Ответ от предыдущего сервера не сможет перерисовать текущую страницу.
    const requestId = ++requestSequence;
    const requestedServer = statusCacheKey();
    if (activeRequestController) activeRequestController.abort();
    const controller = new AbortController();
    activeRequestController = controller;

    const statusProvider = String(cfg.statusProvider || (cfg.gameMonitoringId ? "gamemonitoring" : (cfg.rustServersId ? "rust-servers" : "serverstats"))).trim().toLowerCase();
    const providerNames = { gamemonitoring: "GAMEMONITORING", "rust-servers": "Rust-Servers", serverstats: "ServerStats" };
    const providerName = providerNames[statusProvider] || statusProvider;
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    const started = performance.now();

    try {
      let requestUrl;
      if (statusProvider === "gamemonitoring") {
        const serverId = String(cfg.gameMonitoringId || "").trim();
        if (!/^\d+$/.test(serverId)) {
          throw new Error("Для GAMEMONITORING укажи числовой gameMonitoringId в config.js.");
        }
        requestUrl = "https://api.gamemonitoring.ru/servers/" + serverId + "?v=1.0.0";
      } else if (statusProvider === "rust-servers") {
        const serverId = String(cfg.rustServersId || "").trim();
        if (!/^\d+$/.test(serverId)) {
          throw new Error("Для Rust-Servers укажи числовой rustServersId в config.js.");
        }
        requestUrl = "https://rust-servers.ru/web/json-" + serverId + ".json";
      } else if (statusProvider === "serverstats") {
        const url = new URL("https://serverstats.cc/api/v1/tools/status");
        url.search = new URLSearchParams({
          game: "rust",
          host: cfg.ip,
          port: String(cfg.port)
        }).toString();
        requestUrl = url.toString();
      } else {
        throw new Error("Неизвестный statusProvider: " + statusProvider);
      }

      // Не задаём cache-control / pragma вручную: некоторые API не принимают
      // дополнительные заголовки и могут отвечать 400 на preflight.
      const response = await fetch(requestUrl, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        signal: controller.signal
      });

      let payload;
      try {
        payload = await response.json();
      } catch {
        if (!response.ok) {
          const error = new Error("ServerStats HTTP " + response.status + " (ответ не JSON)");
          error.status = response.status;
          throw error;
        }
        throw new Error(providerName + " вернул невалидный JSON");
      }

      if (!response.ok) {
        const code = typeof payload?.error === "string"
          ? payload.error
          : (payload?.error && typeof payload.error === "object" ? payload.error.code : "");
        const providerMessage = payload?.message ||
          (payload?.error && typeof payload.error === "object" ? payload.error.message : "");
        const message = statusProvider === "serverstats" && response.status === 403 && code === "cross_origin"
          ? "ServerStats отклонил запрос с этого домена (cross_origin, HTTP 403)."
          : (providerMessage || (providerName + " HTTP " + response.status));
        const error = new Error(message);
        error.status = response.status;
        error.code = code || "";
        throw error;
      }

      // GAMEMONITORING отдаёт объект сервера в payload.response;
      // другие провайдеры могут использовать payload.data или корневой объект.
      const data = payload && payload.response && typeof payload.response === "object"
        ? payload.response
        : (payload && payload.data && typeof payload.data === "object" ? payload.data : payload);

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Неожиданный формат ответа " + providerName);
      }
      if (payload.ok === false || payload.success === false || data.ok === false || data.success === false) {
        throw new Error(payload.message || data.message || data.error || (providerName + " сообщил об ошибке"));
      }

      if (requestId !== requestSequence || requestedServer !== statusCacheKey()) return;

      const players = data.players && typeof data.players === "object" ? data.players : {};
      const server = data.server && typeof data.server === "object" ? data.server : {};
      const firstDefined = (...values) => values.find((value) => value !== undefined && value !== null);
      const toNumber = (value) => {
        if (value === undefined || value === null || value === "") return null;
        const number = Number(value);
        return Number.isFinite(number) && number >= 0 ? number : null;
      };
      const parseOnline = (value) => {
        if (typeof value === "boolean") return value;
        if (value === 1 || value === 0) return value === 1;
        const normalized = String(value ?? "").trim().toLowerCase();
        if (["online", "up", "running", "true", "1", "active"].includes(normalized)) return true;
        if (["offline", "down", "stopped", "false", "0", "inactive"].includes(normalized)) return false;
        return null;
      };

      const onlineValue = firstDefined(data.online, data.is_online, server.online, data.status, server.status);
      const online = parseOnline(onlineValue);
      if (online === null) {
        throw new Error("В ответе " + providerName + " нет понятного статуса сервера");
      }

      const current = toNumber(firstDefined(
        players.online, players.current, players.count,
        typeof data.players === "object" ? undefined : data.players,
        data.numplayers, data.players_online, data.player_count, data.onlinePlayers
      ));
      const maximum = toNumber(firstDefined(
        players.max, players.maximum, players.limit,
        data.maxplayers, data.max_players, data.player_max, data.maxPlayers
      ));
      const queue = firstDefined(players.queue, data.queue, server.queue);
      const map = firstDefined(data.map, data.mapname, server.map, data.level);
      const serverName = firstDefined(data.name, data.hostname, server.name, cfg.serverName, cfg.description, "Rust Server");

      $("server-name").textContent = String(serverName);
      $("players").textContent = online ? String(current ?? 0) : "0";
      $("max-players").textContent = maximum === null ? "—" : String(maximum);
      $("map-name").textContent = map ? String(map) : "—";
      $("queue").textContent = queue === undefined || queue === null ? "—" : String(queue);
      $("chart-current").textContent = online ? String(current ?? 0) : "0";
      $("progress").style.width = maximum ? Math.min(100, (current ?? 0) / maximum * 100) + "%" : "0%";
      const latency = performance.now() - started;
      $("api-latency").textContent = "API " + Math.round(latency) + " MS";
      $("last-checked").textContent = "Проверено: " + new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" }).format(new Date());

      $("server-desc").textContent = cfg.description || "Сервер доступен для подключения.";
      setStatus(online ? "online" : "offline", online ? "ОНЛАЙН" : "ОФЛАЙН");

      // Uptime учитывает только ответы API с достоверным статусом.
      // Сетевой сбой или ошибка API не приравниваются к падению игрового сервера.
      saveUptime(online, latency);
      if (current !== null || !online) saveSample(online ? (current ?? 0) : 0);

      lastStatus = {
        online,
        current: current ?? 0,
        maximum,
        map: map ? String(map) : "",
        checkedAt: Date.now()
      };
      storeCachedStatus(lastStatus);
      renderHistory();
    } catch (error) {
      if (requestId !== requestSequence || requestedServer !== statusCacheKey()) return;
      console.warn("Не удалось получить статус сервера:", error);
      $("api-latency").textContent = error.status
        ? "API HTTP " + error.status + (error.code ? " · " + String(error.code).toUpperCase() : "")
        : (error.name === "AbortError" ? "ТАЙМ-АУТ API" : "API НЕДОСТУПЕН");
      $("last-checked").textContent = error.message || "Не удалось получить статус API.";
      if (lastStatus) {
        setStatus("stale", "НЕТ ОБНОВЛЕНИЯ");
      } else {
        setStatus("unknown", error.name === "AbortError" ? "ТАЙМ-АУТ API" : "API НЕДОСТУПЕН");
      }
    } finally {
      window.clearTimeout(timeout);
      if (requestId === requestSequence) activeRequestController = null;
    }
  }

  function setupManualRefresh() {
    const button = $("refresh-status");
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "ПРОВЕРКА…";
      try {
        await updateStatus();
      } finally {
        button.disabled = false;
        button.textContent = "↻ ОБНОВИТЬ";
      }
    });
  }

  function setStatus(state, label) {
    $("status-text").textContent = label;
    $("header-status").textContent = label;
    $("status-dot").className = "status-dot " + state;
    $("live-dot").className = state;
  }

  function historyStorageKey() {
    return "rust-page-history:" + String(cfg.ip || "server") + ":" + String(cfg.port || "");
  }

  function loadSamples() {
    try {
      const parsed = JSON.parse(localStorage.getItem(historyStorageKey()) || "[]");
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
    try { localStorage.setItem(historyStorageKey(), JSON.stringify(samples)); } catch {}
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
