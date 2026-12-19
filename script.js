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
  let currentLanguage = "ru";
  let currentStatusLabel = "ПОДКЛЮЧЕНИЕ";
  const languageStorageKey = "rust-page-language";
  const I18N = {
    ru: {
      "server.connect":"ПОДКЛЮЧИТЬСЯ","server.copyIp":"КОПИРОВАТЬ IP","server.copied":"СКОПИРОВАНО",
      "status.title":"СОСТОЯНИЕ СЕРВЕРА","status.selectServer":"ВЫБРАТЬ СЕРВЕР","status.playersOnline":"ИГРОКОВ ОНЛАЙН",
      "chart.title":"ИСТОРИЯ ОНЛАЙНА","chart.playersNow":"игроков сейчас","chart.dayAgo":"24 ЧАСА НАЗАД","chart.now":"СЕЙЧАС","chart.localNote":"История хранится локально в браузере этого устройства.",
      "profile.title":"ПРОФИЛЬ СЕРВЕРА","profile.kicker":"SERVER SPECIFICATION","profile.note":"Характеристики настраиваются владельцем сервера в config.js. Значения «—» не подтверждены.","profile.region":"РЕГИОН","profile.platform":"ПЛАТФОРМА","profile.type":"ТИП СЕРВЕРА","profile.mode":"РЕЖИМ","profile.team":"ЛИМИТ ГРУППЫ","profile.rates":"РЕЙТЫ РЕСУРСОВ","profile.wipe":"РАСПИСАНИЕ ВАЙПА","profile.blueprints":"ВАЙП ЧЕРТЕЖЕЙ","profile.slots":"СЛОТЫ","profile.notSet":"Не указано","profile.tags":"ОСОБЕННОСТИ",
      "map.title":"КАРТА МИРА","map.kicker":"WORLD INTEL","map.searchLabel":"ПОИСК МЕСТА","map.searchPlaceholder":"Например, Launch Site","map.categoryLabel":"КАТЕГОРИЯ","map.categoryAll":"ВСЁ","map.coordinates":"ПОИСК ПО КООРДИНАТАМ","map.go":"НАЙТИ","map.copyCoordinates":"КОПИРОВАТЬ КООРДИНАТЫ","map.noMapTitle":"КАРТА НЕ ОПУБЛИКОВАНА","map.noMapHint":"Укажи seed и размер карты в config.js, либо добавь прямую ссылку на изображение.","map.seed":"SEED","map.size":"РАЗМЕР","map.markerCount":"МЕТОК","map.open":"ОТКРЫТЬ КАРТУ ↗","map.noMarkers":"Метки не добавлены. Можно указать координаты вручную или нажать на карту.","map.searchEmpty":"Ничего не найдено.","map.invalidCoords":"Введи корректные X и Z в пределах карты.","map.point":"Точка на карте","map.clickHint":"Нажми на карту, чтобы узнать координаты.","map.markersCount":"меток","map.zonesCount":"зон","map.marker":"Метка","map.monument":"Монумент","map.shop":"Магазин","map.safe":"Безопасная зона","map.danger":"Опасная зона","map.other":"Другое",
      "gallery.title":"ГАЛЕРЕЯ СЕРВЕРА","wipe.title":"ИСТОРИЯ ВАЙПОВ","wipe.next":"ДО СЛЕДУЮЩЕГО ВАЙПА","events.title":"СОБЫТИЯ МИРА","leaderboard.title":"ТАБЛИЦА ЛИДЕРОВ","news.title":"НОВОСТИ СЕРВЕРА","uptime.title":"ДОСТУПНОСТЬ СЕРВЕРА","uptime.percent":"НАБЛЮДАЕМЫЙ UPTIME","uptime.latency":"СРЕДНИЙ ОТКЛИК API","uptime.checks":"ПРОВЕРОК ЗА 24 ЧАСА","rules.title":"ПРАВИЛА СЕРВЕРА","team.title":"КОМАНДА",
      "admin.title":"УПРАВЛЕНИЕ ШАБЛОНОМ","admin.open":"ОТКРЫТЬ РЕДАКТОР","admin.close":"ЗАКРЫТЬ РЕДАКТОР","admin.configLabel":"КОНФИГУРАЦИЯ JSON","admin.apply":"ПРИМЕНИТЬ ЛОКАЛЬНО","admin.downloadJs":"СКАЧАТЬ CONFIG.JS","admin.downloadJson":"СКАЧАТЬ JSON","admin.import":"ИМПОРТИРОВАТЬ JSON","admin.reset":"СБРОСИТЬ ЛОКАЛЬНЫЕ ИЗМЕНЕНИЯ",
      "value.europe":"Европа","value.pc":"ПК","value.official":"Официальный","value.vanilla":"Ванильный","value.no":"Нет","value.yes":"Да",
      "status.connecting":"ПОДКЛЮЧЕНИЕ","status.checking":"Проверка…","status.online":"ОНЛАЙН","status.offline":"ОФЛАЙН","status.unknown":"API НЕДОСТУПЕН","status.cached":"СОХРАНЁННЫЕ ДАННЫЕ"
    },
    en: {
      "server.connect":"CONNECT","server.copyIp":"COPY IP","server.copied":"COPIED",
      "status.title":"SERVER STATUS","status.selectServer":"SELECT SERVER","status.playersOnline":"PLAYERS ONLINE",
      "chart.title":"PLAYER HISTORY","chart.playersNow":"players now","chart.dayAgo":"24 HOURS AGO","chart.now":"NOW","chart.localNote":"History is stored locally in this browser.",
      "profile.title":"SERVER PROFILE","profile.kicker":"SERVER SPECIFICATION","profile.note":"Server details are configured by the owner in config.js. A dash means the value is not confirmed.","profile.region":"REGION","profile.platform":"PLATFORM","profile.type":"SERVER TYPE","profile.mode":"GAME MODE","profile.team":"TEAM LIMIT","profile.rates":"GATHER RATES","profile.wipe":"WIPE SCHEDULE","profile.blueprints":"BLUEPRINT WIPE","profile.slots":"SLOTS","profile.notSet":"Not specified","profile.tags":"FEATURES",
      "map.title":"WORLD MAP","map.kicker":"WORLD INTEL","map.searchLabel":"FIND A LOCATION","map.searchPlaceholder":"For example, Launch Site","map.categoryLabel":"CATEGORY","map.categoryAll":"ALL","map.coordinates":"FIND BY COORDINATES","map.go":"GO","map.copyCoordinates":"COPY COORDINATES","map.noMapTitle":"MAP NOT AVAILABLE","map.noMapHint":"Set the seed and map size in config.js or add a direct image URL.","map.seed":"SEED","map.size":"SIZE","map.markerCount":"MARKERS","map.open":"OPEN MAP ↗","map.noMarkers":"No markers configured. Enter coordinates or click the map.","map.searchEmpty":"Nothing found.","map.invalidCoords":"Enter valid X and Z within the map bounds.","map.point":"Map point","map.clickHint":"Click the map to read coordinates.","map.markersCount":"markers","map.zonesCount":"zones","map.marker":"Marker","map.monument":"Monument","map.shop":"Shop","map.safe":"Safe zone","map.danger":"Danger zone","map.other":"Other",
      "gallery.title":"SERVER GALLERY","wipe.title":"WIPE HISTORY","wipe.next":"UNTIL NEXT WIPE","events.title":"WORLD EVENTS","leaderboard.title":"LEADERBOARD","news.title":"SERVER NEWS","uptime.title":"SERVER UPTIME","uptime.percent":"OBSERVED UPTIME","uptime.latency":"AVERAGE API RESPONSE","uptime.checks":"CHECKS IN 24 HOURS","rules.title":"SERVER RULES","team.title":"STAFF TEAM",
      "admin.title":"TEMPLATE SETTINGS","admin.open":"OPEN EDITOR","admin.close":"CLOSE EDITOR","admin.configLabel":"JSON CONFIGURATION","admin.apply":"APPLY LOCALLY","admin.downloadJs":"DOWNLOAD CONFIG.JS","admin.downloadJson":"DOWNLOAD JSON","admin.import":"IMPORT JSON","admin.reset":"RESET LOCAL CHANGES",
      "value.europe":"Europe","value.pc":"PC","value.official":"Official","value.vanilla":"Vanilla","value.no":"No","value.yes":"Yes",
      "status.connecting":"CONNECTING","status.checking":"CHECKING…","status.online":"ONLINE","status.offline":"OFFLINE","status.unknown":"API UNAVAILABLE","status.cached":"CACHED DATA"
    }
  };
  function t(key){return (I18N[currentLanguage]&&I18N[currentLanguage][key])||I18N.ru[key]||key;}
  function applyTranslations(){
    document.documentElement.lang=currentLanguage;
    document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.placeholder=t(el.dataset.i18nPlaceholder);});
    const toggle=$("language-toggle");
    if(toggle){toggle.textContent=currentLanguage==="ru"?"EN":"RU";toggle.title=currentLanguage==="ru"?"Switch to English":"Переключить на русский";toggle.setAttribute("aria-label",toggle.title);}
    const adminToggle=$("admin-toggle");
    if(adminToggle)adminToggle.textContent=$("admin-panel").hidden?t("admin.open"):t("admin.close");
    const states={"ПОДКЛЮЧЕНИЕ":"status.connecting","Проверка…":"status.checking","ОНЛАЙН":"status.online","ОФЛАЙН":"status.offline","API НЕДОСТУПЕН":"status.unknown","СОХРАНЁННЫЕ ДАННЫЕ":"status.cached"};
    if(states[currentStatusLabel]){$("status-text").textContent=t(states[currentStatusLabel]);$("header-status").textContent=t(states[currentStatusLabel]);}
  }
  function setupLanguage(){
    try{currentLanguage=localStorage.getItem(languageStorageKey)==="en"?"en":"ru";}catch{currentLanguage="ru";}
    applyTranslations();
    $("language-toggle").addEventListener("click",()=>{
      currentLanguage=currentLanguage==="ru"?"en":"ru";
      try{localStorage.setItem(languageStorageKey,currentLanguage);}catch{}
      applyTranslations();setupServerProfile();setupMap();renderHistory();
    });
  }
  function translateProfileValue(value){
    if(value===true)return t("value.yes");if(value===false)return t("value.no");
    const normalized=String(value??"").trim();
    const known={"Европа":"value.europe","Europe":"value.europe","PC":"value.pc","ПК":"value.pc","Официальный":"value.official","Official":"value.official","Vanilla":"value.vanilla","Ванильный":"value.vanilla","Да":"value.yes","Yes":"value.yes","Нет":"value.no","No":"value.no"};
    return known[normalized]?t(known[normalized]):(normalized||"—");
  }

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
      team: "team-section", editor: "admin-section", links: "links-section", profile: "profile-section"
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
    setupLanguage();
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
    setupServerProfile();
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
    setupServerProfile();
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
      serverProfile: active.profile || baseConfig.serverProfile || {},
      mapSeed: active.mapSeed ?? baseConfig.mapSeed,
      mapSize: active.mapSize ?? baseConfig.mapSize,
      mapImageUrl: active.mapImageUrl || baseConfig.mapImageUrl || "",
      mapMarkers: active.mapMarkers || baseConfig.mapMarkers || [],
      mapZones: active.mapZones || baseConfig.mapZones || [],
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
        serverProfile: next.profile || baseConfig.serverProfile || {},
        mapSeed: next.mapSeed ?? baseConfig.mapSeed,
        mapSize: next.mapSize ?? baseConfig.mapSize,
        mapImageUrl: next.mapImageUrl || baseConfig.mapImageUrl || "",
        mapMarkers: next.mapMarkers || baseConfig.mapMarkers || [],
        mapZones: next.mapZones || baseConfig.mapZones || [],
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
      setupServerProfile();
      setupMap();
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
      $("admin-toggle").textContent = panel.hidden ? t("admin.open") : t("admin.close");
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
        $("copy-btn").textContent = t("server.copied");
      } catch {
        $("copy-btn").textContent = value;
      }
      window.setTimeout(() => { $("copy-btn").textContent = t("server.copyIp"); }, 1600);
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

  function setupMap(){
    const frame=$("map-frame"),tools=$("map-tools"),seed=Number(cfg.mapSeed)||0,size=Number(cfg.mapSize)||0;
    const markers=Array.isArray(cfg.mapMarkers)?cfg.mapMarkers:[],zones=Array.isArray(cfg.mapZones)?cfg.mapZones:[];
    $("map-seed").textContent=seed?String(seed):"—";$("map-size").textContent=size?size+" м":"—";
    $("map-marker-count").textContent=String(markers.length);$("map-copy-coordinates").hidden=true;
    const image=safeUrl(cfg.mapImageUrl);
    if(!image){
      tools.hidden=true;frame.innerHTML='<div class="map-placeholder"><img src="assets/icons/map.svg" alt="" width="58" height="58"><strong>'+escapeHTML(t("map.noMapTitle"))+'</strong><span>'+escapeHTML(t("map.noMapHint"))+'</span></div>';
      $("map-selection").textContent=t("map.noMarkers");$("map-markers-list").innerHTML="";$("map-open").hidden=true;return;
    }
    tools.hidden=false;
    frame.innerHTML='<div class="map-canvas"><img class="map-image" src="'+escapeHTML(image)+'" alt="Rust world map" loading="lazy"><div class="map-overlay" id="map-overlay"></div></div>'+
      '<div class="map-controls" role="group" aria-label="Map zoom controls"><button type="button" data-map-zoom="in" aria-label="Zoom in" title="Zoom in">+</button><button type="button" data-map-zoom="out" aria-label="Zoom out" title="Zoom out">−</button><button type="button" data-map-zoom="reset" aria-label="Reset zoom" title="Reset zoom">↺</button></div>';
    const canvas=frame.querySelector(".map-canvas"),overlay=$("map-overlay"),search=$("map-search"),categorySelect=$("map-category"),markerList=$("map-markers-list");
    const coordinateX=$("map-coordinate-x"),coordinateZ=$("map-coordinate-z"),copyCoordinates=$("map-copy-coordinates");
    let scale=1,offsetX=0,offsetY=0,drag=null,activeCoordinates=null,currentMarker=null;
    const applyTransform=()=>{
      const limitX=canvas.offsetWidth*(scale-1)/2,limitY=canvas.offsetHeight*(scale-1)/2;
      offsetX=Math.max(-limitX,Math.min(limitX,offsetX));offsetY=Math.max(-limitY,Math.min(limitY,offsetY));
      canvas.style.transform="translate("+offsetX+"px,"+offsetY+"px) scale("+scale+")";
    };
    const toX=v=>Math.max(0,Math.min(100,(Number(v)/size+.5)*100));
    const toY=v=>Math.max(0,Math.min(100,(.5-Number(v)/size)*100));
    const centerAt=(x,z)=>{
      if(!size)return;scale=Math.max(scale,2);offsetX=(.5-toX(x)/100)*canvas.offsetWidth*scale;offsetY=(.5-toY(z)/100)*canvas.offsetHeight*scale;applyTransform();
    };
    const categoryLabel=category=>{
      const key="map."+String(category||"other").toLowerCase(),value=t(key);
      return value===key?String(category||"other").replace(/[_-]/g," "):value;
    };
    const selectPoint=(name,x,z,description)=>{
      activeCoordinates={x:Math.round(x),z:Math.round(z)};coordinateX.value=String(activeCoordinates.x);coordinateZ.value=String(activeCoordinates.z);
      $("map-selection").textContent=name+" · X: "+activeCoordinates.x+" · Z: "+activeCoordinates.z+(description?" · "+description:"");
      copyCoordinates.hidden=false;copyCoordinates.textContent=t("map.copyCoordinates");
    };
    const showPoint=(x,z)=>{
      if(currentMarker)currentMarker.remove();currentMarker=document.createElement("span");currentMarker.className="map-marker map-marker-current";
      currentMarker.style.left=toX(x)+"%";currentMarker.style.top=toY(z)+"%";currentMarker.title=t("map.point")+" X: "+Math.round(x)+" Z: "+Math.round(z);overlay.appendChild(currentMarker);
    };
    const filterItems=()=>{
      const query=String(search.value||"").trim().toLowerCase(),category=categorySelect.value;
      overlay.querySelectorAll(".map-marker:not(.map-marker-current),.map-zone").forEach(el=>{
        const categoryMatch=category==="all"||el.dataset.category===category,queryMatch=!query||(el.dataset.search||"").includes(query);el.hidden=!(categoryMatch&&queryMatch);
      });
      const visible=[];
      markerList.querySelectorAll("[data-marker-index]").forEach(button=>{
        const marker=markers[Number(button.dataset.markerIndex)],categoryMatch=category==="all"||String(marker.category||"other")===category;
        const text=[marker.name,marker.description,marker.category].join(" ").toLowerCase(),queryMatch=!query||text.includes(query);
        button.hidden=!(categoryMatch&&queryMatch);if(!button.hidden)visible.push(button);
      });
      markerList.querySelector(".map-list-empty")?.remove();
      if(!visible.length){const empty=document.createElement("p");empty.className="map-list-empty";empty.textContent=query||markers.length?t("map.searchEmpty"):t("map.noMarkers");markerList.appendChild(empty);}
    };
    const zoom=action=>{
      if(action==="reset"){scale=1;offsetX=0;offsetY=0;}else scale=Math.max(1,Math.min(5,scale+(action==="in"?.25:-.25)));
      if(scale===1){offsetX=0;offsetY=0;}applyTransform();
    };
    frame.querySelectorAll("[data-map-zoom]").forEach(button=>button.addEventListener("click",()=>zoom(button.dataset.mapZoom)));
    frame.addEventListener("pointerdown",event=>{
      if(scale<=1||event.target.closest(".map-controls")||event.target.closest(".map-marker"))return;
      drag={x:event.clientX,y:event.clientY,offsetX,offsetY};frame.setPointerCapture(event.pointerId);
    });
    frame.addEventListener("pointermove",event=>{if(!drag)return;offsetX=drag.offsetX+event.clientX-drag.x;offsetY=drag.offsetY+event.clientY-drag.y;applyTransform();});
    const stopDrag=()=>{drag=null;};frame.addEventListener("pointerup",stopDrag);frame.addEventListener("pointercancel",stopDrag);
    frame.addEventListener("wheel",event=>{if(event.target.closest(".map-controls"))return;event.preventDefault();zoom(event.deltaY<0?"in":"out");},{passive:false});
    const categories=[...new Set([...markers.map(m=>String(m.category||"other")),...zones.map(z=>String(z.type||"other"))])];
    categorySelect.innerHTML='<option value="all">'+escapeHTML(t("map.categoryAll"))+'</option>'+categories.map(category=>'<option value="'+escapeHTML(category)+'">'+escapeHTML(categoryLabel(category))+'</option>').join("");
    categorySelect.addEventListener("change",filterItems);search.addEventListener("input",filterItems);
    zones.forEach(zone=>{
      if(!size||!Number.isFinite(Number(zone.x))||!Number.isFinite(Number(zone.z)))return;
      const element=document.createElement("span"),diameter=Math.max(1,Math.min(100,(Number(zone.radius||100)*2/size)*100));
      element.className="map-zone"+(zone.type?" "+String(zone.type).replace(/[^a-z0-9_-]/gi,""):"");
      element.dataset.category=String(zone.type||"other");element.dataset.search=[zone.name,zone.description,zone.type].join(" ").toLowerCase();
      element.style.left=toX(zone.x)+"%";element.style.top=toY(zone.z)+"%";element.style.width=diameter+"%";element.style.aspectRatio="1";
      element.title=zone.name||t("map.marker");overlay.appendChild(element);
    });
    markerList.innerHTML="";
    markers.forEach((marker,index)=>{
      if(!size||!Number.isFinite(Number(marker.x))||!Number.isFinite(Number(marker.z)))return;
      const pin=document.createElement("button");pin.type="button";pin.className="map-marker";pin.dataset.category=String(marker.category||"other");
      pin.dataset.search=[marker.name,marker.description,marker.category].join(" ").toLowerCase();pin.style.left=toX(marker.x)+"%";pin.style.top=toY(marker.z)+"%";
      pin.title=marker.name||t("map.marker");pin.setAttribute("aria-label",marker.name||t("map.marker"));
      const selectMarker=()=>{selectPoint(marker.name||t("map.marker"),marker.x,marker.z,marker.description);centerAt(marker.x,marker.z);};
      pin.addEventListener("click",selectMarker);overlay.appendChild(pin);
      const item=document.createElement("button");item.type="button";item.className="map-list-item";item.dataset.markerIndex=String(index);
      item.innerHTML='<span class="map-list-dot"></span><span class="map-list-copy"><strong>'+escapeHTML(marker.name||t("map.marker"))+'</strong><small>'+escapeHTML(categoryLabel(marker.category||"other"))+' · X '+escapeHTML(marker.x)+' / Z '+escapeHTML(marker.z)+'</small></span><span class="map-list-arrow">↗</span>';
      item.addEventListener("click",selectMarker);markerList.appendChild(item);
    });
    overlay.addEventListener("click",event=>{
      if(event.target.closest(".map-marker")||event.target!==overlay||!size)return;
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      const xp=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),yp=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
      const x=Math.round((xp-.5)*size),z=Math.round((.5-yp)*size);selectPoint(t("map.point"),x,z);showPoint(x,z);
    });
    $("map-go-coordinates").addEventListener("click",()=>{
      const x=Number(coordinateX.value),z=Number(coordinateZ.value);
      if(!Number.isFinite(x)||!Number.isFinite(z)||!size||Math.abs(x)>size/2||Math.abs(z)>size/2){$("map-selection").textContent=t("map.invalidCoords");return;}
      selectPoint(t("map.point"),x,z);showPoint(x,z);centerAt(x,z);
    });
    copyCoordinates.addEventListener("click",async()=>{
      if(!activeCoordinates)return;const value=activeCoordinates.x+" "+activeCoordinates.z;
      try{await navigator.clipboard.writeText(value);copyCoordinates.textContent=currentLanguage==="ru"?"СКОПИРОВАНО":"COPIED";}
      catch{$("map-selection").textContent=value;}
    });
    filterItems();
    $("map-selection").textContent=(markers.length||zones.length)?markers.length+" "+t("map.markersCount")+" · "+zones.length+" "+t("map.zonesCount")+". "+t("map.clickHint"):t("map.noMarkers")+" "+t("map.clickHint");
    if(seed>0&&size>0){$("map-open").href="https://rustmaps.com/map/"+encodeURIComponent(size+"_"+seed);$("map-open").hidden=false;}else $("map-open").hidden=true;
  }

  function setupServerProfile(){
    const profile=cfg.serverProfile&&typeof cfg.serverProfile==="object"?cfg.serverProfile:{};
    const fields=[["profile.region",profile.region],["profile.platform",profile.platform],["profile.type",profile.serverType],["profile.mode",profile.gameMode],
      ["profile.team",profile.teamLimit],["profile.rates",profile.gatherRate],["profile.wipe",profile.wipeSchedule],["profile.blueprints",profile.blueprintWipe],
      ["profile.slots",lastStatus&&lastStatus.maximum!==null&&lastStatus.maximum!==undefined?lastStatus.maximum:""]];
    $("server-profile-grid").innerHTML=fields.map(([label,value])=>'<div class="server-profile-item"><small>'+escapeHTML(t(label))+'</small><strong>'+escapeHTML(value===undefined||value===null||value===""?t("profile.notSet"):translateProfileValue(value))+'</strong></div>').join("");
    const tags=Array.isArray(profile.tags)?profile.tags.filter(Boolean).slice(0,20):[];
    $("server-profile-tags").innerHTML=tags.length?'<span class="server-profile-tags-title">'+escapeHTML(t("profile.tags"))+'</span>'+tags.map(tag=>'<span class="server-profile-tag">'+escapeHTML(translateProfileValue(tag))+'</span>').join(""):"";
    $("server-profile-tags").hidden=tags.length===0;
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
      setupServerProfile();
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
    currentStatusLabel=label;
    const labels={"ПОДКЛЮЧЕНИЕ":"status.connecting","Проверка…":"status.checking","ОНЛАЙН":"status.online","ОФЛАЙН":"status.offline","API НЕДОСТУПЕН":"status.unknown","СОХРАНЁННЫЕ ДАННЫЕ":"status.cached"};
    const displayed=labels[label]?t(labels[label]):label;
    $("status-text").textContent=displayed;
    $("header-status").textContent=displayed;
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
      host.innerHTML = '<p class="muted">' + (currentLanguage==="ru"?"График заполнится после нескольких проверок. Данные не отправляются на отдельный сервер.":"The chart will fill after a few checks. Data is not sent to a separate server.") + '</p>';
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
