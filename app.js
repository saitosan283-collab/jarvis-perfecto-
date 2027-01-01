const WORKER_URL = "https://jarvix-worker.jtsolucionesni.workers.dev";
(() => {
  const $ = (id) => document.getElementById(id);
  const KEY_PREFIX = "jp_";

  async function apiRequest(path, options = {}) {
    const key = (read("api_key", "") || "").trim();
    if (!key) throw new Error("Conecta JARVIX desde Inicio → Configurar conexión segura.");
    const requestUrl = `${WORKER_URL}${path}`;
    const method = (options.method || "GET").toUpperCase();
    console.info(`[JARVIX] ${method} ${requestUrl}`);
    const response = await fetch(requestUrl, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Jarvix-Access": key,
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Worker respondió ${response.status}.`);
    return data;
  }

  const read = (k, fallback = null) => {
    try {
      const v = localStorage.getItem(KEY_PREFIX + k);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  };

  const write = (k, v) => {
    try {
      localStorage.setItem(KEY_PREFIX + k, v);
      return true;
    } catch {
      return false;
    }
  };

  const readJSON = (k, fallback) => {
    try {
      const raw = read(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeJSON = (k, val) => write(k, JSON.stringify(val));

  // Constantes de referencia temporal (HOY = Martes 29 de diciembre de 2026)
  const TODAY_ISO = "2026-12-29";
  const MONTHS_ES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const MONTHS_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const DAYS_FULL = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const DAYS_UPPER = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];

  const BASE_MEMORIES = 128;
  const XP_MAX = 3500;
  let xpCurrent = Number(read("xp", "2450")) || 2450;

  let toastTimer = null;
  function toast(msg) {
    const el = $("hud-toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  // Sonido futurista sutil
  function playChime(freqStart = 320, freqEnd = 680, dur = 0.14) {
    if (read("sonido", "1") === "0") return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch {
      // Silencio si el navegador bloquea autoplay
    }
  }

  function vibrate(ms = 12) {
    if (read("vibra", "1") === "1") navigator.vibrate?.(ms);
  }

  // Nombre de usuario (por defecto Jacbil)
  function getUserName() {
    return (read("nombre", "Jacbil") || "Jacbil").trim() || "Jacbil";
  }

  function syncUserIdentity() {
    const name = getUserName();
    document.querySelectorAll(".js-user-name").forEach((el) => {
      el.textContent = name;
    });
    const nameInput = $("user-name-input");
    if (nameInput) nameInput.value = name;

    const photo = read("foto");
    const avPhoto = $("av-photo");
    const avJ = $("av-j-3d");
    const fotoSub = $("foto-sub");
    if (photo && avPhoto && avJ) {
      avPhoto.src = photo;
      avPhoto.hidden = false;
      avJ.hidden = true;
      if (fotoSub) fotoSub.textContent = "Avatar personalizado activo";
    } else if (avPhoto && avJ) {
      avPhoto.hidden = true;
      avJ.hidden = false;
      if (fotoSub) fotoSub.textContent = "Actualiza tu avatar";
    }
  }

  // Navegación entre pantallas
  const SCREENS = ["reactor", "modulos", "calendario", "panel", "chat", "energia", "recordatorios", "contactos", "chats", "mensajes", "enviar", "progreso"];
  let currentScreen = "reactor";

  function goTo(id, silent = false) {
    if (!SCREENS.includes(id)) return;
    currentScreen = id;
    SCREENS.forEach((s) => {
      const el = $(s);
      if (el) el.hidden = s !== id;
    });

    document.querySelectorAll(".hud-nav-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.go === id);
    });
    const coreNav = $("btn-core-pulse");
    if (coreNav) coreNav.classList.toggle("is-active", id === "reactor");

    const shell = $("app-shell");
    if (shell) shell.classList.toggle("is-reactor-mode", id === "reactor");

    const viewport = $("screen-viewport");
    if (viewport) {
      viewport.scrollTop = 0;
      viewport.classList.toggle("is-reactor-view", id === "reactor");
    }

    if (id === "reactor") {
      requestAnimationFrame(() => window.jarvisFX?.resizeBigReactor?.());
    }
    if (id === "calendario") renderCalendar();
    if (id === "progreso") window.jarvisPersonalProgress?.render();
    if (id === "energia") renderEnergy();
    if (id === "chat") renderChat();
    if (id === "panel") syncPanelStats();
    if (id === "recordatorios") renderRemoteReminders();
    if (id === "contactos") renderRemoteContacts();
    if (id === "chats") renderRemoteChats();
    if (id === "mensajes") renderRemoteMessages();
    if (id === "enviar") renderSendContacts();
    if (id !== "panel") resetSecretTap();

    if (!silent) {
      playChime(360, 560, 0.08);
      vibrate(10);
    }
  }

  window.jarvisNavigate = (id) => goTo(id);

  document.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.dataset.go;
      if (target === "reactor" && currentScreen === "reactor") {
        window.jarvisFX?.bigPulse?.();
        playChime(520, 980, 0.16);
        vibrate(12);
        return;
      }
      goTo(target);
    });
  });

  // Reactor MK VII y pulso central
  const triggerReactorPulse = (nx = 0.78, ny = 0.16) => {
    window.jarvisFX?.pulse?.(nx, ny);
    const arc = $("arc-mk7");
    if (arc) {
      arc.classList.remove("is-pulsing");
      void arc.offsetWidth;
      arc.classList.add("is-pulsing");
    }
    playChime(220, 880, 0.24);
    vibrate(20);
  };

  $("arc-mk7")?.addEventListener("click", () => {
    triggerReactorPulse(0.76, 0.16);
    toast("Reactor MK VII · Núcleo estable al 87%");
  });

  $("big-reactor-trigger")?.addEventListener("click", () => {
    window.jarvisFX?.bigPulse?.();
    playChime(520, 980, 0.16);
    vibrate(12);
  });

  $("btn-rx-voice")?.addEventListener("click", () => {
    $("btn-mic")?.click();
  });

  $("btn-rx-mic")?.addEventListener("click", () => {
    $("btn-mic")?.click();
  });

  $("rx-listen-copy")?.addEventListener("click", () => {
    goTo("chat");
    setTimeout(() => $("ask-input")?.focus(), 140);
  });

  $("btn-alerts")?.addEventListener("click", () => {
    const evs = readJSON("eventos", []).filter((e) => e.d === TODAY_ISO);
    if (evs.length) {
      toast(`${evs.length} evento(s) para hoy, 29 de dic.`);
    } else {
      toast("Sistema Óptimo · Sin alertas pendientes");
    }
  });

  $("btn-quick-settings")?.addEventListener("click", () => openModal("modal-ajustes"));

  // ============================================================
  // PANTALLA 1 — MI PANEL (Stats, XP, Foto, Modo Oscuro, Memoria)
  // ============================================================
  function addXP(amount) {
    xpCurrent = Math.min(XP_MAX, xpCurrent + amount);
    write("xp", String(xpCurrent));
    syncPanelStats();
  }

  function syncPanelStats() {
    const extraMem = readJSON("memoria", []).length;
    const totalMem = BASE_MEMORIES + extraMem;
    const memStat = $("stat-memorias");
    const memModal = $("mem-count-modal");
    if (memStat) memStat.textContent = String(totalMem);
    if (memModal) memModal.textContent = String(totalMem);

    const pct = Math.min(100, Math.round((xpCurrent / XP_MAX) * 100));
    const fill = $("xp-fill");
    const nums = $("xp-nums");
    const track = $("xp-track");
    if (fill) fill.style.width = `${pct}%`;
    if (track) track.setAttribute("aria-valuenow", String(pct));
    if (nums) {
      nums.innerHTML = `<strong>${pct}%</strong> · ${xpCurrent.toLocaleString("en-US")} / ${XP_MAX.toLocaleString("en-US")} XP`;
    }

    const chatTag = $("chat-mode-tag");
    if (chatTag) chatTag.textContent = "J.A.R.V.I.S. · WORKER";

    const lvlVal = Math.max(1, Math.min(99, Number(read("nivel", "7")) || 7));
    const lvlEl = $("panel-level-val");
    if (lvlEl) lvlEl.textContent = `NIVEL ${lvlVal}`;

    const plan = read("plan", "pro") === "free" ? "free" : "pro";
    const planEl = $("panel-plan-val");
    if (planEl) planEl.textContent = plan === "pro" ? "PREMIUM" : "GRATIS";

    const noticeEl = $("panel-status-notice");
    if (noticeEl) {
      const blocked = read("usuario_bloqueado", "0") === "1";
      const off = read("jarvis_apagado", "0") === "1";
      if (blocked) {
        noticeEl.textContent = "Acceso bloqueado por el administrador.";
        noticeEl.hidden = false;
      } else if (off) {
        noticeEl.textContent = "JARVIS está apagado temporalmente para este usuario.";
        noticeEl.hidden = false;
      } else {
        noticeEl.hidden = true;
      }
    }
  }

  // Cambiar foto de perfil
  $("foto-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const size = Math.min(img.width, img.height);
      c.width = 256;
      c.height = 256;
      c.getContext("2d").drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 256, 256);
      write("foto", c.toDataURL("image/jpeg", 0.88));
      URL.revokeObjectURL(img.src);
      syncUserIdentity();
      toast("Avatar actualizado");
      addXP(25);
    };
    img.src = URL.createObjectURL(file);
  });

  // Modo Oscuro toggle
  function applyTheme() {
    const isLight = read("claro", "0") === "1";
    document.body.classList.toggle("theme-light", isLight);
    const btn = $("btn-modo-oscuro");
    const toggle = $("modo-toggle");
    const sub = $("modo-sub");
    if (btn) btn.setAttribute("aria-checked", String(!isLight));
    if (toggle) toggle.classList.toggle("is-on", !isLight);
    if (sub) sub.textContent = isLight ? "Tema actual: Claro" : "Tema actual: Oscuro";
  }

  $("btn-modo-oscuro")?.addEventListener("click", () => {
    const isLight = read("claro", "0") === "1";
    write("claro", isLight ? "0" : "1");
    applyTheme();
    playChime(isLight ? 420 : 620, isLight ? 240 : 780, 0.12);
    toast(isLight ? "Modo Oscuro activado" : "Modo Claro activado");
  });

  // Modales holográficos
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
    if (id === "modal-memoria") renderMemories();
    if (id === "modal-ajustes") syncPrefsUI();
    if (id === "modal-api") {
      if ($("api-key-input")) $("api-key-input").value = read("api_key", "") || "";
      if ($("api-modal-status")) $("api-modal-status").textContent = "";
    }
  }

  function closeAllModals() {
    document.querySelectorAll(".hud-modal-backdrop").forEach((m) => { m.hidden = true; });
  }

  document.querySelectorAll("[data-open-modal]").forEach((el) => {
    el.addEventListener("click", () => openModal(el.dataset.openModal));
  });

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeAllModals);
  });

  document.querySelectorAll(".hud-modal-backdrop").forEach((bd) => {
    bd.addEventListener("click", (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  // Modal Mi Memoria
  function renderMemories() {
    const list = $("mem-list");
    if (!list) return;
    const mems = readJSON("memoria", []);
    list.textContent = "";
    if (!mems.length) {
      const empty = document.createElement("p");
      empty.className = "modal-desc";
      empty.textContent = "Tus 128 memorias base del núcleo están activas. Agrega un nuevo recuerdo arriba para ampliar el contexto.";
      list.append(empty);
      return;
    }
    mems.forEach((m, idx) => {
      const row = document.createElement("div");
      row.className = "mem-row";
      const txt = document.createElement("span");
      txt.textContent = m;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ev-del-btn";
      del.textContent = "×";
      del.setAttribute("aria-label", "Eliminar memoria");
      del.onclick = () => {
        const next = readJSON("memoria", []);
        next.splice(idx, 1);
        writeJSON("memoria", next);
        renderMemories();
        syncPanelStats();
      };
      row.append(txt, del);
      list.append(row);
    });
  }

  $("btn-add-mem")?.addEventListener("click", () => {
    const input = $("mem-new-input");
    const val = (input?.value || "").trim();
    if (!val) return;
    const mems = readJSON("memoria", []);
    if (!mems.includes(val)) {
      mems.unshift(val);
      writeJSON("memoria", mems);
      addXP(15);
    }
    if (input) input.value = "";
    renderMemories();
    syncPanelStats();
    toast("Recuerdo guardado en memoria");
  });

  $("btn-export-backup")?.addEventListener("click", () => {
    const dump = {};
    Object.keys(localStorage)
      .filter((k) => k.startsWith(KEY_PREFIX) && k !== "jp_llave" && k !== "jp_api_key")
      .forEach((k) => { dump[k] = localStorage.getItem(k); });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" }));
    a.download = "jarvis-respaldo.json";
    a.click();
    toast("Respaldo exportado");
  });

  $("import-backup-input")?.addEventListener("change", async (e) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;
      const data = JSON.parse(await file.text());
      Object.entries(data).forEach(([k, v]) => {
        if (k.startsWith(KEY_PREFIX)) localStorage.setItem(k, String(v));
      });
      syncUserIdentity();
      syncPanelStats();
      applyTheme();
      renderMemories();
      toast("Respaldo restaurado");
    } catch {
      toast("Archivo de respaldo no válido");
    }
  });

  // Modal Preferencias
  function syncPrefsUI() {
    const vozVal = $("pref-voz-val");
    const sonVal = $("pref-sonido-val");
    const vibVal = $("pref-vibra-val");
    if (vozVal) vozVal.textContent = read("habla", "1") === "0" ? "Apagada" : "Encendida";
    if (sonVal) sonVal.textContent = read("sonido", "1") === "0" ? "Apagados" : "Encendidos";
    if (vibVal) vibVal.textContent = read("vibra", "1") === "0" ? "Apagada" : "Encendida";
  }

  $("pref-voz")?.addEventListener("click", () => {
    write("habla", read("habla", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-sonido")?.addEventListener("click", () => {
    write("sonido", read("sonido", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-vibra")?.addEventListener("click", () => {
    write("vibra", read("vibra", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-reset-avatar")?.addEventListener("click", () => {
    try { localStorage.removeItem("jp_foto"); } catch {}
    syncUserIdentity();
    toast("Avatar 3D 'J' restaurado");
  });
  $("btn-save-prefs")?.addEventListener("click", () => {
    const nextName = ($("user-name-input")?.value || "").trim() || "Jacbil";
    write("nombre", nextName);
    syncUserIdentity();
    closeAllModals();
    toast("Preferencias aplicadas");
  });

  // ============================================================
  // PANTALLA 2 — CALENDARIO (DICIEMBRE 2026 · DÍA 29 HOY)
  // ============================================================
  let calYear = 2026;
  let calMonth = 11; // 0-indexed: 11 = Diciembre
  let selectedISO = TODAY_ISO;

  const toISO = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  function parseISO(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function formatTime12(time24) {
    if (!time24) return "";
    const [hh, mm] = time24.split(":").map(Number);
    const ampm = hh >= 12 ? "PM" : "AM";
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
  }

  function renderCalendar() {
    const grid = $("cal-grid");
    if (!grid) return;

    const events = readJSON("eventos", []);
    const eventDays = new Set(events.map((ev) => ev.d));

    const monthName = MONTHS_ES[calMonth].toUpperCase();
    const titleEl = $("cal-title");
    if (titleEl) {
      titleEl.innerHTML = `${monthName} <span class="gold-year">${calYear}</span>`;
    }
    const subEl = $("cal-subtitle");
    if (subEl) subEl.textContent = `MES ${calMonth + 1} · VISTA MENSUAL`;

    const firstDay = new Date(calYear, calMonth, 1);
    const offset = (firstDay.getDay() + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const daysInPrev = new Date(calYear, calMonth, 0).getDate();

    const selDate = parseISO(selectedISO);
    const selColIdx = (selDate.getDay() + 6) % 7;
    document.querySelectorAll("#cal-weekdays span").forEach((sp, i) => {
      sp.classList.toggle("is-active", i === selColIdx);
    });

    grid.textContent = "";

    const addCell = (y, m, d, isOut) => {
      const iso = toISO(y, m, d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      if (isOut) btn.classList.add("is-out");
      if (iso === TODAY_ISO) btn.classList.add("is-today");
      if (iso === selectedISO) btn.classList.add("is-selected");
      if (eventDays.has(iso)) btn.classList.add("has-event");
      btn.textContent = String(d);
      btn.setAttribute("aria-label", `${d} de ${MONTHS_ES[m]} ${y}`);
      btn.onclick = () => {
        selectedISO = iso;
        calYear = y;
        calMonth = m;
        const fechaInput = $("ev-fecha");
        if (fechaInput) fechaInput.value = iso;
        renderCalendar();
      };
      grid.append(btn);
    };

    for (let i = offset - 1; i >= 0; i--) {
      const pm = calMonth === 0 ? 11 : calMonth - 1;
      const py = calMonth === 0 ? calYear - 1 : calYear;
      addCell(py, pm, daysInPrev - i, true);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      addCell(calYear, calMonth, d, false);
    }

    const total = offset + daysInMonth;
    const rem = (7 - (total % 7)) % 7;
    for (let d = 1; d <= rem; d++) {
      const nm = calMonth === 11 ? 0 : calMonth + 1;
      const ny = calMonth === 11 ? calYear + 1 : calYear;
      addCell(ny, nm, d, true);
    }

    // Pie de la tarjeta de calendario
    const sDay = selDate.getDate();
    const sMonth = selDate.getMonth();
    const sYear = selDate.getFullYear();
    const footLeft = $("cal-foot-left");
    const footRight = $("cal-foot-right");
    if (footLeft) footLeft.innerHTML = `<strong class="gold-txt">${sDay}</strong> · ${DAYS_UPPER[selDate.getDay()]}`;
    if (footRight) footRight.innerHTML = `${sDay} · <strong class="gold-txt">${MONTHS_ES[sMonth].toUpperCase()}</strong> ${sYear}`;

    // Sección del día seleccionado
    const dayNum = $("sel-day-num");
    const monthYr = $("sel-month-yr");
    const dayTitle = $("sel-day-title");
    const dayStatus = $("sel-day-status");
    const evArea = $("cal-events-area");

    if (dayNum) dayNum.textContent = String(sDay);
    if (monthYr) monthYr.textContent = `${MONTHS_SHORT[sMonth]} ${sYear}`;
    if (dayTitle) dayTitle.textContent = `${DAYS_FULL[selDate.getDay()]} ${sDay} de ${MONTHS_ES[sMonth].toLowerCase()}`;

    const dayEvents = events
      .map((ev, idx) => ({ ...ev, idx }))
      .filter((ev) => ev.d === selectedISO)
      .sort((a, b) => (a.h || "99:99").localeCompare(b.h || "99:99"));

    if (dayStatus) {
      const span = dayStatus.querySelector("span");
      const prefix = selectedISO === TODAY_ISO ? "Hoy · " : "";
      if (span) {
        span.textContent = dayEvents.length
          ? `${prefix}${dayEvents.length} evento${dayEvents.length === 1 ? "" : "s"} programado${dayEvents.length === 1 ? "" : "s"}`
          : `${prefix}Sin eventos programados`;
      }
    }

    if (evArea) {
      evArea.textContent = "";
      if (!dayEvents.length) {
        evArea.innerHTML = `
          <div class="cal-empty-state">
            <div class="empty-cal-ring" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="16" rx="2.5"/>
                <path d="M8 3v4M16 3v4M3 10h18"/>
                <circle cx="17.5" cy="17.5" r="4" fill="#000" stroke="#00D4FF"/>
                <path d="M17.5 15.8v3.4M15.8 17.5h3.4" stroke="#FFD700"/>
              </svg>
            </div>
            <div>
              <strong>Sin eventos</strong>
              <p>No tienes nada programado</p>
            </div>
          </div>`;
      } else {
        dayEvents.forEach((ev) => {
          const item = document.createElement("div");
          item.className = "ev-item";
          const meta = document.createElement("div");
          meta.className = "ev-item-meta";
          const strong = document.createElement("strong");
          strong.textContent = ev.t;
          meta.append(strong);
          if (ev.h) {
            const small = document.createElement("small");
            small.textContent = formatTime12(ev.h);
            meta.append(small);
          }
          if (ev.desc) {
            const p = document.createElement("p");
            p.textContent = ev.desc;
            meta.append(p);
          }
          const del = document.createElement("button");
          del.type = "button";
          del.className = "ev-del-btn";
          del.textContent = "Quitar";
          del.onclick = () => {
            const all = readJSON("eventos", []);
            all.splice(ev.idx, 1);
            writeJSON("eventos", all);
            renderCalendar();
            toast("Evento eliminado");
          };
          item.append(meta, del);
          evArea.append(item);
        });
      }
    }
  }

  $("cal-prev")?.addEventListener("click", () => {
    calMonth -= 1;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    renderCalendar();
  });

  $("cal-next")?.addEventListener("click", () => {
    calMonth += 1;
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    renderCalendar();
  });

  $("btn-focus-ev")?.addEventListener("click", () => {
    $("ev-titulo")?.focus();
  });

  $("ev-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const titleEl = $("ev-titulo");
    const dateEl = $("ev-fecha");
    const timeEl = $("ev-hora");
    const descEl = $("ev-desc");

    const title = (titleEl?.value || "").trim();
    if (!title) {
      titleEl?.focus();
      toast("Escribe el nombre del evento");
      return;
    }

    const isoDate = dateEl?.value || selectedISO || TODAY_ISO;
    const all = readJSON("eventos", []);
    all.push({
      d: isoDate,
      t: title,
      h: timeEl?.value || "",
      desc: (descEl?.value || "").trim()
    });
    writeJSON("eventos", all);

    const targetDate = parseISO(isoDate);
    calYear = targetDate.getFullYear();
    calMonth = targetDate.getMonth();
    selectedISO = isoDate;

    if (titleEl) titleEl.value = "";
    if (descEl) descEl.value = "";

    renderCalendar();
    addXP(30);
    playChime(440, 880, 0.16);
    toast("Evento agregado · +30 XP");
  });

  // ============================================================
  // CHAT + BARRA INFERIOR "PREGUNTA A JARVIS..." + VOZ
  // ============================================================
  function getChats() {
    const saved = readJSON("chats", null);
    if (saved && saved.length) return saved;
    return [
      {
        r: "model",
        t: `Buenas noches, ${getUserName()}. Soy J.A.R.V.I.S. Todos los sistemas del Mark VII operan al 87% y de forma óptima. ¿En qué puedo asistirte hoy?`
      }
    ];
  }

  function renderChat() {
    const feed = $("chat-feed");
    if (!feed) return;
    feed.textContent = "";
    getChats().forEach((msg) => {
      const bubble = document.createElement("div");
      bubble.className = `chat-bubble ${msg.r === "user" ? "is-user" : "is-bot"}`;
      const tag = document.createElement("small");
      tag.textContent = msg.r === "user" ? getUserName().toUpperCase() : "J.A.R.V.I.S.";
      const body = document.createElement("span");
      body.textContent = msg.t;
      bubble.append(tag, body);
      feed.append(bubble);
    });
    const viewport = $("screen-viewport");
    if (viewport && currentScreen === "chat") {
      setTimeout(() => { viewport.scrollTop = viewport.scrollHeight; }, 30);
    }
  }

  function pushChat(role, text) {
    const list = getChats();
    list.push({ r: role, t: text });
    writeJSON("chats", list.slice(-60));
    if (currentScreen === "chat") renderChat();
  }

  const IMPROVEMENT_HISTORY_KEY = "mejoras_historial";
  const IMPROVEMENT_HISTORY_LIMIT = 5;
  let improvementMode = false;
  let improvementBusy = false;
  let pendingImprovement = null;

  function getImprovementHistory() {
    const history = readJSON(IMPROVEMENT_HISTORY_KEY, []);
    return Array.isArray(history) ? history : [];
  }

  function saveImprovementOutcome({ action = "improvement", summary, success, status, proposal = null, pullRequestUrl = "", historyId = "" }) {
    const history = getImprovementHistory();
    if (action === "undo" && success && historyId) {
      const previous = history.find((entry) => entry.id === historyId);
      if (previous) previous.undone = true;
    }
    history.unshift({
      id: `improvement-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      action,
      summary: String(summary || "Mejora de JARVIS").slice(0, 240),
      date: new Date().toISOString(),
      success: Boolean(success),
      status: String(status || "Sin resultado").slice(0, 180),
      proposal,
      pullRequestUrl,
    });
    const saved = writeJSON(IMPROVEMENT_HISTORY_KEY, history.slice(0, IMPROVEMENT_HISTORY_LIMIT));
    renderImprovementHistory();
    if (!saved) toast("No se pudo guardar el historial de mejoras en este navegador.");
  }

  function renderImprovementHistory() {
    const list = $("auto-improvement-history");
    const undoButton = $("improvement-undo");
    const history = getImprovementHistory();
    const undoable = history.find((entry) => entry.action === "improvement" && entry.success && !entry.undone && entry.proposal);
    if (undoButton) undoButton.disabled = !undoable || improvementBusy || Boolean(pendingImprovement);
    if (!list) return;
    list.replaceChildren();
    if (!history.length) {
      const empty = document.createElement("p");
      empty.textContent = "Todavía no hay mejoras registradas en este navegador.";
      list.append(empty);
      return;
    }
    history.forEach((entry) => {
      const item = document.createElement("article");
      item.className = "data-card";
      const title = document.createElement("strong");
      title.textContent = entry.summary;
      const detail = document.createElement("small");
      const date = Number.isFinite(Date.parse(entry.date))
        ? new Date(entry.date).toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short" })
        : "Fecha desconocida";
      detail.textContent = `${date} · ${entry.success ? "Sí" : "No"}: ${entry.status}${entry.undone ? " · Deshecha" : ""}`;
      item.append(title, detail);
      if (entry.pullRequestUrl) {
        const link = document.createElement("a");
        link.href = entry.pullRequestUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Ver PR";
        item.append(link);
      }
      list.append(item);
    });
  }

  function setImprovementMode(enabled) {
    improvementMode = Boolean(enabled) && !pendingImprovement && !improvementBusy;
    const button = $("btn-improvement-mode");
    const input = $("ask-input");
    if (button) {
      button.textContent = improvementMode ? "Cancelar mejora" : "Mejorar app";
      button.setAttribute("aria-pressed", String(improvementMode));
      button.disabled = Boolean(pendingImprovement || improvementBusy);
    }
    if (input) {
      input.placeholder = improvementMode ? "Describe qué quieres mejorar..." : "Pregunta a JARVIS...";
      input.setAttribute("aria-label", improvementMode ? "Describe qué quieres mejorar" : "Pregunta a JARVIS");
      if (improvementMode) input.focus();
    }
  }

  function renderImprovementReview(proposal) {
    const review = $("improvement-review");
    if (!review) return;
    $("improvement-summary").textContent = proposal.summary;
    $("improvement-file").textContent = `Archivo: ${proposal.path} · Rama: ${proposal.branch}`;
    $("improvement-original").textContent = proposal.original;
    $("improvement-updated").textContent = proposal.updated;
    review.hidden = false;
  }

  function clearImprovementReview() {
    pendingImprovement = null;
    const review = $("improvement-review");
    if (review) review.hidden = true;
    $("improvement-original").textContent = "";
    $("improvement-updated").textContent = "";
    setImprovementMode(false);
    renderImprovementHistory();
  }

  function renderAutoImprovementRecommendations(recommendations) {
    const host = $("auto-improvement-suggestions");
    const status = $("auto-improvement-status");
    if (!host || !status) return;
    host.replaceChildren();
    recommendations.forEach((recommendation, index) => {
      const card = document.createElement("article");
      card.className = "data-card";
      const copy = document.createElement("div");
      copy.className = "data-card-copy";
      const title = document.createElement("strong");
      title.textContent = `${index + 1}. ${recommendation.title}`;
      const description = document.createElement("small");
      description.textContent = recommendation.description;
      const choose = document.createElement("button");
      choose.type = "button";
      choose.className = "data-action";
      choose.textContent = "Elegir mejora";
      choose.addEventListener("click", () => {
        goTo("chat");
        requestCodeImprovement(recommendation.request);
      });
      copy.append(title, description);
      card.append(copy, choose);
      host.append(card);
    });
    status.textContent = "Señor, encontré 3 mejoras que te pueden ayudar: 1, 2 y 3. ¿Cuál quieres que haga?";
  }

  async function loadAutoImprovementRecommendations() {
    const status = $("auto-improvement-status");
    if (!status) return;
    if (!(read("api_key", "") || "").trim()) {
      status.textContent = "Conecta JARVIX para revisar el código y preparar tres mejoras.";
      return;
    }
    status.textContent = "JARVIS está revisando el código permitido…";
    try {
      const result = await apiRequest("/api/mejoras/revisar", { method: "POST", body: "{}" });
      if (!Array.isArray(result.recommendations) || result.recommendations.length !== 3) {
        throw new Error("No recibí tres recomendaciones válidas.");
      }
      renderAutoImprovementRecommendations(result.recommendations);
    } catch (error) {
      status.textContent = `No pude revisar el código: ${error.message}`;
    }
  }

  async function requestCodeImprovement(prompt) {
    if (improvementBusy || pendingImprovement) return;
    improvementBusy = true;
    setImprovementMode(false);
    pushChat("user", prompt);
    const status = $("chat-status");
    const submit = $("btn-send");
    const modeButton = $("btn-improvement-mode");
    if (status) status.textContent = "Preparando una propuesta para revisar; todavía no se guardará nada.";
    if (submit) submit.disabled = true;
    if (modeButton) modeButton.disabled = true;
    try {
      const result = await apiRequest("/api/mejoras/proponer", {
        method: "POST",
        body: JSON.stringify({ request: prompt }),
      });
      if (!result.proposal) throw new Error("No se recibió una propuesta válida.");
      pendingImprovement = result.proposal;
      renderImprovementReview(pendingImprovement);
      pushChat("model", `Preparé un cambio para ${pendingImprovement.path}. Revisa el contenido antes de aceptar; todavía no se ha hecho ningún commit.`);
      if (status) status.textContent = "Revisa el cambio y elige «Aceptar y crear PR» o «Cancelar».";
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo preparar la mejora.";
      saveImprovementOutcome({ summary: prompt, success: false, status: message });
      pushChat("model", message);
      if (status) status.textContent = "No se creó ningún cambio.";
    } finally {
      improvementBusy = false;
      if (submit) submit.disabled = false;
      setImprovementMode(false);
      renderImprovementHistory();
    }
  }

  async function confirmCodeImprovement() {
    if (!pendingImprovement || improvementBusy) return;
    improvementBusy = true;
    const proposal = pendingImprovement;
    const status = $("chat-status");
    const accept = $("improvement-accept");
    const cancel = $("improvement-cancel");
    if (accept) accept.disabled = true;
    if (cancel) cancel.disabled = true;
    if (status) status.textContent = "Publicando la propuesta aprobada en GitHub…";
    try {
      const result = await apiRequest("/api/mejoras/confirmar", {
        method: "POST",
        body: JSON.stringify({ proposal }),
      });
      saveImprovementOutcome({
        action: proposal.action === "undo" ? "undo" : "improvement",
        summary: result.summary || proposal.summary,
        success: true,
        status: "PR creado",
        proposal,
        pullRequestUrl: result.pullRequestUrl,
        historyId: proposal.historyId,
      });
      clearImprovementReview();
      pushChat("model", `Mejora publicada en la rama ${result.branch} y PR creado: ${result.pullRequestUrl}`);
      if (status) status.textContent = "PR creado en GitHub.";
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo publicar la mejora.";
      saveImprovementOutcome({
        action: proposal.action === "undo" ? "undo" : "improvement",
        summary: proposal.summary,
        success: false,
        status: message,
        proposal,
      });
      pushChat("model", message);
      if (status) status.textContent = "La propuesta sigue pendiente; revisa GitHub antes de volver a aceptar.";
    } finally {
      improvementBusy = false;
      if (accept) accept.disabled = false;
      if (cancel) cancel.disabled = false;
      setImprovementMode(false);
      renderImprovementHistory();
    }
  }

  async function undoLastImprovement() {
    if (improvementBusy || pendingImprovement) return;
    const previous = getImprovementHistory().find((entry) => entry.action === "improvement" && entry.success && !entry.undone && entry.proposal);
    if (!previous) return;
    improvementBusy = true;
    goTo("chat");
    const status = $("chat-status");
    if (status) status.textContent = "Preparando una propuesta segura para deshacer la última mejora…";
    renderImprovementHistory();
    try {
      const result = await apiRequest("/api/mejoras/deshacer", {
        method: "POST",
        body: JSON.stringify({ proposal: previous.proposal, historyId: previous.id }),
      });
      pendingImprovement = result.proposal;
      renderImprovementReview(pendingImprovement);
      pushChat("model", "Preparé el cambio inverso. Revisa el contenido y apruébalo para crear un PR de reversión.");
      if (status) status.textContent = "Revisa la reversión y elige «Aceptar y crear PR».";
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo preparar la reversión.";
      saveImprovementOutcome({ action: "undo", summary: `Deshacer: ${previous.summary}`, success: false, status: message });
      pushChat("model", message);
      if (status) status.textContent = message;
    } finally {
      improvementBusy = false;
      setImprovementMode(false);
      renderImprovementHistory();
    }
  }

  $("btn-improvement-mode")?.addEventListener("click", () => {
    setImprovementMode(!improvementMode);
  });
  $("improvement-accept")?.addEventListener("click", confirmCodeImprovement);
  $("improvement-cancel")?.addEventListener("click", () => {
    if (improvementBusy) return;
    clearImprovementReview();
    if ($("chat-status")) $("chat-status").textContent = "Propuesta cancelada; no se guardó ningún cambio.";
  });
  $("improvement-undo")?.addEventListener("click", undoLastImprovement);

  let audioCtx, audioSource, voiceTurn = 0;
  function unlockAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error("Este navegador no permite reproducir audio.");
    audioCtx ||= new AudioContext();
    return audioCtx.state === "running" ? Promise.resolve() : audioCtx.resume();
  }
  function primeAudio() {
    try {
      unlockAudio().catch(() => {});
    } catch {}
  }
  function stopVoice() {
    voiceTurn++;
    try { audioSource?.stop(); } catch {}
  }
  document.addEventListener("pointerdown", primeAudio, true);
  document.addEventListener("keydown", primeAudio, true);
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("#btn-mic, #btn-rx-mic")) stopVoice();
    setTimeout(() => { if (read("habla", "1") === "0") stopVoice(); });
  }, true);

  async function speakText(text) {
    if (read("habla", "1") === "0") return;
    stopVoice();
    const turn = voiceTurn;
    const statusEl = $("voice-status");
    if (statusEl) {
      statusEl.textContent = "Generando audio...";
      statusEl.classList.remove("is-error");
    }
    try {
      const res = await fetch(`${WORKER_URL}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.replace(/[*#_`]/g, ""), voice: read("voz", "jarvis") }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
      const buffer = await audioCtx.decodeAudioData(await res.arrayBuffer());
      if (turn !== voiceTurn || read("habla", "1") === "0") return;
      await unlockAudio();
      audioSource = audioCtx.createBufferSource();
      audioSource.buffer = buffer;
      audioSource.connect(audioCtx.destination);
      audioSource.onended = () => {
        if (turn === voiceTurn && statusEl) statusEl.textContent = "";
      };
      audioSource.start();
      if (statusEl) statusEl.textContent = "Reproduciendo respuesta...";
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (statusEl) {
        statusEl.textContent = `No se pudo reproducir la voz: ${message}`;
        statusEl.classList.add("is-error");
      }
      toast(`Voz: ${message}`);
    }
  }

  const voiceBar = document.createElement("div");
  voiceBar.style.cssText = "display:flex;gap:8px;margin:8px 0";
  const paintVoices = () => voiceBar.querySelectorAll("button").forEach((b) => {
    const active = b.dataset.voice === read("voz", "jarvis");
    b.setAttribute("aria-pressed", String(active));
    b.style.background = active ? "#00d4ff" : "transparent";
    b.style.color = active ? "#000" : "#00d4ff";
  });
  [["jarvis", "Jarvis"], ["gracioso", "Chistoso"], ["psicologo", "Psicólogo"]].forEach(([id, label]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.voice = id;
    b.textContent = label;
    b.style.cssText = "flex:1;padding:10px;border:1px solid #00d4ff;border-radius:10px";
    b.addEventListener("click", () => {
      stopVoice();
      write("voz", id);
      paintVoices();
    });
    voiceBar.appendChild(b);
  });
  document.getElementById("chat-status")?.after(voiceBar);
  paintVoices();

  async function sendToJarvis(raw, isRetry = false) {
    const prompt = raw.trim();
    if (!prompt) return;
    if (currentScreen !== "chat") goTo("chat");

    if (!isRetry) pushChat("user", prompt);
    const statusEl = $("chat-status");

    if (read("usuario_bloqueado", "0") === "1") {
      pushChat("model", "Acceso bloqueado por el administrador.");
      if (statusEl) statusEl.textContent = "Usuario bloqueado";
      return;
    }
    if (read("jarvis_apagado", "0") === "1") {
      pushChat("model", "JARVIS está apagado para este usuario.");
      if (statusEl) statusEl.textContent = "JARVIS apagado";
      return;
    }

    if (statusEl) statusEl.textContent = "Procesando en núcleo J.A.R.V.I.S...";

    try {
      const requestUrl = `${WORKER_URL}/chat`;
      console.info(`[JARVIX] POST ${requestUrl}`);
      const response = await fetch(requestUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt, voice: read("voz", "jarvis") })
      });
      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = null;
      }

      if (!response.ok) {
        const detail = data?.error || data?.message || responseText.trim()
          || `Worker respondió ${response.status} ${response.statusText}.`;
        throw new Error(detail);
      }

      const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
      if (!reply) {
        throw new Error(data?.error || data?.message || responseText.trim()
          || "El Worker devolvió una respuesta vacía.");
      }
      pushChat("model", reply);
      if (statusEl) statusEl.textContent = "J.A.R.V.I.S. · Worker conectado";
      speakText(reply);
      addXP(10);
    } catch {
      if (!isRetry) {
        pushChat("model", "Estoy reparándome, dame 5 segundos.");
        if (statusEl) statusEl.textContent = "Reintentando conexión...";
        setTimeout(() => sendToJarvis(prompt, true), 5000);
        return;
      }
      pushChat("model", "No pude reconectarme todavía. Inténtalo de nuevo en un momento.");
      if (statusEl) statusEl.textContent = "J.A.R.V.I.S. · reconexión pendiente";
      toast("No se pudo conectar con JARVIS.");
    }
  }

  $("ask-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("ask-input");
    const val = input?.value || "";
    if (!val.trim()) return;
    primeAudio();
    if (input) input.value = "";
    if (improvementMode) requestCodeImprovement(val);
    else sendToJarvis(val);
  });

  $("btn-clear-chat")?.addEventListener("click", () => {
    writeJSON("chats", []);
    renderChat();
    toast("Historial de chat reiniciado");
  });

  // CRM JARVIX remoto (Cloudflare Worker + D1)
  let remoteContacts = [];
  const setRemoteStatus = (id, message, isError = false) => {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-error", isError);
  };

  function makeRemoteCard(title, detail, actions = []) {
    const card = document.createElement("article");
    card.className = "data-card";
    const copy = document.createElement("div");
    copy.className = "data-card-copy";
    const strong = document.createElement("strong");
    strong.textContent = title;
    const small = document.createElement("small");
    small.textContent = detail;
    copy.append(strong, small);
    card.append(copy);
    if (actions.length) {
      const tools = document.createElement("div");
      tools.className = "data-card-actions";
      actions.forEach(({ label, onClick, danger = false }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = danger ? "data-action is-danger" : "data-action";
        button.textContent = label;
        button.addEventListener("click", onClick);
        tools.append(button);
      });
      card.append(tools);
    }
    return card;
  }

  function syncContactOptions() {
    ["messages-contact", "send-contact"].forEach((id) => {
      const select = $(id);
      if (!select) return;
      const previous = select.value;
      const firstText = id === "send-contact" ? "Selecciona un contacto" : "Todos los contactos";
      select.replaceChildren(new Option(firstText, ""));
      remoteContacts.forEach((contact) => select.add(new Option(`${contact.name} · ${contact.phone}`, String(contact.id))));
      if ([...select.options].some((option) => option.value === previous)) select.value = previous;
    });
  }

  async function loadRemoteContacts(query = "") {
    const data = await apiRequest(`/api/contacts${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    remoteContacts = data.contacts || [];
    syncContactOptions();
    return remoteContacts;
  }

  async function renderRemoteReminders() {
    const list = $("reminders-list");
    if (!list) return;
    list.replaceChildren();
    setRemoteStatus("reminders-status", "Sincronizando con D1…");
    try {
      const data = await apiRequest("/api/reminders");
      const reminders = data.reminders || [];
      setRemoteStatus("reminders-status", `${reminders.filter((item) => !item.done).length} pendientes · ${reminders.length} en total`);
      if (!reminders.length) {
        list.append(makeRemoteCard("Sin recordatorios", "Agrega un recordatorio para comenzar."));
        return;
      }
      reminders.forEach((item) => {
        const detail = [item.due_at, Number(item.done) ? "Completado" : "Pendiente"].filter(Boolean).join(" · ");
        list.append(makeRemoteCard(item.title, detail, [
          { label: Number(item.done) ? "Reabrir" : "Completar", onClick: async () => {
            try {
              await apiRequest(`/api/reminders/${item.id}`, { method: "POST", body: JSON.stringify({ done: !Number(item.done) }) });
              await renderRemoteReminders();
            } catch (error) { setRemoteStatus("reminders-status", error.message, true); }
          } },
          { label: "Eliminar", danger: true, onClick: async () => {
            try {
              await apiRequest(`/api/reminders/${item.id}`, { method: "POST", body: JSON.stringify({ action: "delete" }) });
              await renderRemoteReminders();
              toast("Recordatorio eliminado");
            } catch (error) { setRemoteStatus("reminders-status", error.message, true); }
          } }
        ]));
      });
    } catch (error) {
      setRemoteStatus("reminders-status", error.message, true);
    }
  }

  async function renderRemoteContacts() {
    const list = $("contacts-list");
    if (!list) return;
    list.replaceChildren();
    setRemoteStatus("contacts-status", "Sincronizando con D1…");
    try {
      const query = $("contact-search")?.value.trim() || "";
      const contacts = await loadRemoteContacts(query);
      setRemoteStatus("contacts-status", `${contacts.length} contacto${contacts.length === 1 ? "" : "s"}`);
      if (!contacts.length) {
        list.append(makeRemoteCard("Agenda vacía", "Guarda un contacto con nombre y teléfono."));
        return;
      }
      contacts.forEach((contact) => list.append(makeRemoteCard(contact.name, `${contact.phone}${contact.notes ? ` · ${contact.notes}` : ""}`, [
        { label: "Chat", onClick: () => { goTo("mensajes"); if ($("messages-contact")) $("messages-contact").value = String(contact.id); renderRemoteMessages(); } },
        { label: "Enviar", onClick: () => { goTo("enviar"); if ($("send-contact")) $("send-contact").value = String(contact.id); } }
      ])));
    } catch (error) {
      setRemoteStatus("contacts-status", error.message, true);
    }
  }

  async function renderRemoteChats() {
    const list = $("chats-list");
    if (!list) return;
    list.replaceChildren();
    setRemoteStatus("chats-status", "Sincronizando con D1…");
    try {
      const data = await apiRequest("/api/chats");
      const chats = data.chats || [];
      setRemoteStatus("chats-status", `${chats.length} conversación${chats.length === 1 ? "" : "es"}`);
      if (!chats.length) {
        list.append(makeRemoteCard("Aún no hay chats", "Los chats se crean al guardar o recibir mensajes."));
        return;
      }
      chats.forEach((chat) => list.append(makeRemoteCard(chat.name, chat.last_message || "Sin mensajes todavía", [
        { label: "Ver mensajes", onClick: () => {
          goTo("mensajes");
          if ($("messages-contact")) $("messages-contact").value = String(chat.contact_id);
          renderRemoteMessages();
        } },
        { label: "Responder", onClick: () => { goTo("enviar"); if ($("send-contact")) $("send-contact").value = String(chat.contact_id); } }
      ])));
    } catch (error) {
      setRemoteStatus("chats-status", error.message, true);
    }
  }

  async function renderRemoteMessages() {
    const list = $("messages-list");
    if (!list) return;
    list.replaceChildren();
    setRemoteStatus("messages-status", "Cargando mensajes…");
    try {
      await loadRemoteContacts();
      const contactId = $("messages-contact")?.value || "";
      const data = await apiRequest(`/api/messages${contactId ? `?contact_id=${encodeURIComponent(contactId)}` : ""}`);
      const messages = (data.messages || []).slice().reverse();
      setRemoteStatus("messages-status", `${messages.length} mensaje${messages.length === 1 ? "" : "s"}`);
      if (!messages.length) {
        list.append(makeRemoteCard("Sin mensajes", "Los mensajes registrados aparecerán aquí."));
        return;
      }
      messages.forEach((message) => {
        const person = message.contact_name || remoteContacts.find((contact) => String(contact.id) === String(contactId))?.name || "Contacto";
        const kind = message.direction === "out" ? "Enviado" : "Recibido";
        const date = message.created_at ? new Date(`${message.created_at.replace(" ", "T")}Z`).toLocaleString("es-NI", { dateStyle: "short", timeStyle: "short" }) : "";
        list.append(makeRemoteCard(`${person} · ${kind}`, `${message.body}${date ? ` · ${date}` : ""}`));
      });
    } catch (error) {
      setRemoteStatus("messages-status", error.message, true);
    }
  }

  async function renderSendContacts() {
    try {
      await loadRemoteContacts();
      setRemoteStatus("send-status", remoteContacts.length ? "Selecciona un destinatario para guardar el mensaje." : "Agrega un contacto antes de enviar.");
    } catch (error) {
      setRemoteStatus("send-status", error.message, true);
    }
  }

  $("reminder-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = $("reminder-title")?.value.trim() || "";
    const dueAt = $("reminder-due")?.value || "";
    if (!title) return;
    try {
      await apiRequest("/api/reminders", { method: "POST", body: JSON.stringify({ title, due_at: dueAt }) });
      $("reminder-form").reset();
      await renderRemoteReminders();
      toast("Recordatorio guardado en D1");
    } catch (error) { setRemoteStatus("reminders-status", error.message, true); }
  });

  $("contact-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = $("contact-name")?.value.trim() || "";
    const phone = $("contact-phone")?.value.trim() || "";
    const notes = $("contact-notes")?.value.trim() || "";
    try {
      await apiRequest("/api/contacts", { method: "POST", body: JSON.stringify({ name, phone, notes }) });
      $("contact-form").reset();
      await renderRemoteContacts();
      toast("Contacto guardado en D1");
    } catch (error) { setRemoteStatus("contacts-status", error.message, true); }
  });

  $("contact-search")?.addEventListener("input", () => renderRemoteContacts());
  $("messages-contact")?.addEventListener("change", renderRemoteMessages);
  $("chats-refresh")?.addEventListener("click", renderRemoteChats);

  $("send-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const contactId = Number($("send-contact")?.value || 0);
    const body = $("send-body")?.value.trim() || "";
    if (!contactId || !body) return;
    try {
      await apiRequest("/api/messages", { method: "POST", body: JSON.stringify({ contact_id: contactId, body, direction: "out" }) });
      $("send-body").value = "";
      setRemoteStatus("send-status", "Mensaje registrado en JARVIX/D1 como saliente; no se envió por WhatsApp/SMS.");
      toast("Mensaje registrado");
    } catch (error) { setRemoteStatus("send-status", error.message, true); }
  });

  $("api-connect")?.addEventListener("click", async () => {
    const key = ($("api-key-input")?.value || "").trim();
    if (!key) {
      setRemoteStatus("api-modal-status", "Introduce la ADMIN_KEY.", true);
      return;
    }
    write("api_key", key);
    setRemoteStatus("api-modal-status", "Verificando credenciales y Worker…");
    try {
      const dashboard = await apiRequest("/api/dashboard");
      setRemoteStatus("api-modal-status", `Conectado · ${dashboard.contacts_count} contactos · memoria ${dashboard.memory_retention_days} días.`);
      if ($("home-connection-status")) $("home-connection-status").textContent = `JARVIX conectado · ${dashboard.contacts_count} contactos · D1`;
      toast("Conexión JARVIX verificada");
      setTimeout(() => closeAllModals(), 450);
      if (currentScreen === "recordatorios") renderRemoteReminders();
      if (currentScreen === "contactos") renderRemoteContacts();
      if (currentScreen === "chats") renderRemoteChats();
      if (currentScreen === "mensajes") renderRemoteMessages();
      if (currentScreen === "enviar") renderSendContacts();
    } catch (error) {
      write("api_key", "");
      setRemoteStatus("api-modal-status", error.message, true);
    }
  });

  $("api-disconnect")?.addEventListener("click", () => {
    write("api_key", "");
    if ($("api-key-input")) $("api-key-input").value = "";
    if ($("home-connection-status")) $("home-connection-status").textContent = "Worker desconectado · los datos siguen en D1";
    setRemoteStatus("api-modal-status", "Clave borrada de este dispositivo.");
  });

  // Micrófono (Web Speech API)
  let recognition = null;
  const micBtn = $("btn-mic");
  micBtn?.addEventListener("click", () => {
    if (read("usuario_bloqueado", "0") === "1") {
      toast("Acceso bloqueado por el administrador");
      return;
    }
    if (read("jarvis_apagado", "0") === "1") {
      toast("JARVIS está apagado para este usuario");
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("Reconocimiento de voz no disponible aquí");
      $("ask-input")?.focus();
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    const r = (recognition = new SR());
    r.lang = "es-NI";
    r.interimResults = false;
    micBtn.classList.add("is-listening");
    $("btn-rx-mic")?.classList.add("is-listening");
    window.jarvisFX?.setListening?.(true);
    toast("Escuchando... habla ahora");

    r.onresult = (e) => {
      const said = e.results?.[0]?.[0]?.transcript || "";
      if (said) {
        $("ask-input").value = said;
        sendToJarvis(said);
        $("ask-input").value = "";
      }
    };
    r.onerror = () => toast("No se pudo captar audio");
    r.onend = () => {
      recognition = null;
      micBtn.classList.remove("is-listening");
      $("btn-rx-mic")?.classList.remove("is-listening");
      window.jarvisFX?.setListening?.(false);
    };
    try {
      r.start();
    } catch {
      recognition = null;
      micBtn.classList.remove("is-listening");
      $("btn-rx-mic")?.classList.remove("is-listening");
      window.jarvisFX?.setListening?.(false);
    }
  });

  // ============================================================
  // VISTA ENERGÍA Y TAREAS
  // ============================================================
  function renderEnergy() {
    const net = $("energy-net");
    if (net) net.textContent = navigator.onLine ? "Conectado" : "Modo offline";

    const batt = $("energy-batt");
    const pctVal = 87;
    const setGauge = (p) => {
      const arc = $("energy-ring-arc");
      const big = $("energy-big-pct");
      const topVal = $("stat-energy-val");
      const topBar = $("stat-energy-bar");
      const modSub = $("mod-energy-sub");
      const rxPwr = $("rx-pwr-val");
      const circ = 351.86;
      if (arc) arc.style.strokeDashoffset = String(circ * (1 - p / 100));
      if (big) big.textContent = `${p}%`;
      if (topVal) topVal.textContent = `${p}%`;
      if (topBar) topBar.style.width = `${p}%`;
      if (modSub) modSub.textContent = `${p}% · Consumo óptimo`;
      if (rxPwr) rxPwr.textContent = `${p}%`;
    };

    setGauge(pctVal);
    if (batt) batt.textContent = "87% · Estable";
    navigator.getBattery?.().then((b) => {
      const p = Math.round(b.level * 100);
      if (batt) batt.textContent = `${p}% (${b.charging ? "cargando" : "en batería"})`;
      setGauge(p);
    }).catch(() => {});

    const mood = Number(read("animo_hoy", "4")) || 4;
    const moodLabel = $("energy-mood-label");
    if (moodLabel) moodLabel.textContent = `${mood} / 5`;
    document.querySelectorAll("[data-energy-lvl]").forEach((btn) => {
      btn.classList.toggle("is-on", Number(btn.dataset.energyLvl) === mood);
    });

    const tasksList = $("tasks-list");
    if (!tasksList) return;
    const tasks = readJSON("tareas", []);
    tasksList.textContent = "";
    if (!tasks.length) {
      const p = document.createElement("p");
      p.className = "modal-desc";
      p.textContent = "Sin tareas pendientes. Agrega una prioridad arriba.";
      tasksList.append(p);
      return;
    }
    tasks.forEach((task, idx) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `task-row${task.ok ? " is-done" : ""}`;
      row.textContent = `${task.ok ? "● " : "○ "}${task.t}`;
      row.onclick = () => {
        const next = readJSON("tareas", []);
        next[idx].ok = !next[idx].ok;
        writeJSON("tareas", next);
        renderEnergy();
      };
      tasksList.append(row);
    });
  }

  document.querySelectorAll("[data-energy-lvl]").forEach((btn) => {
    btn.addEventListener("click", () => {
      write("animo_hoy", btn.dataset.energyLvl);
      renderEnergy();
      toast(`Energía personal: ${btn.dataset.energyLvl}/5`);
    });
  });

  $("btn-add-tarea")?.addEventListener("click", () => {
    const input = $("tarea-input");
    const txt = (input?.value || "").trim();
    if (!txt) return;
    const tasks = readJSON("tareas", []);
    tasks.unshift({ t: txt, ok: false });
    writeJSON("tareas", tasks);
    if (input) input.value = "";
    renderEnergy();
    toast("Tarea agregada");
  });

  // ============================================================
  // PANEL MAESTRO OCULTO — Solo dueño (5 toques en J dorada + PIN)
  // ============================================================
  const SECRET_TAP_TARGET = 5;
  const SECRET_TAP_WINDOW_MS = 950;
  const PIN_MIN_LEN = 4;
  const PIN_MAX_LEN = 6;
  const PIN_MAX_ATTEMPTS = 5;
  const PIN_LOCKOUT_MS = 30000;

  let secretTapCount = 0;
  let secretTapTimer = null;

  let masterOpen = false;
  let pinMode = "verify"; // "setup-1" | "setup-2" | "verify" | "change-old" | "change-new-1" | "change-new-2"
  let pinBuffer = "";
  let pinTempFirst = "";
  let pinAttempts = 0;
  let pinLockUntil = 0;
  let pinLockTimer = null;

  let pmFilter = "all";
  let pmSearch = "";
  let pmConfirmAction = null;

  const DEFAULT_LOCAL_USERS = [
    { id: "u-elena", name: "Elena R.", plan: "pro", energy: 92, level: 5, memCount: 84, memKB: 18.4, blocked: false, jarvisOff: false },
    { id: "u-mateo", name: "Mateo G.", plan: "free", energy: 74, level: 2, memCount: 19, memKB: 3.1, blocked: false, jarvisOff: false },
    { id: "u-sofia", name: "Sofía M.", plan: "pro", energy: 81, level: 6, memCount: 112, memKB: 24.7, blocked: false, jarvisOff: false },
    { id: "u-luis", name: "Luis V.", plan: "free", energy: 45, level: 1, memCount: 8, memKB: 1.2, blocked: true, jarvisOff: true }
  ];

  function resetSecretTap() {
    secretTapCount = 0;
    clearTimeout(secretTapTimer);
    secretTapTimer = null;
  }

  function makeSalt() {
    try {
      const buf = new Uint8Array(12);
      crypto.getRandomValues(buf);
      return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
    }
  }

  async function hashPin(pin, salt) {
    const raw = `${salt}:${pin}:jarvis-owner`;
    if (window.crypto?.subtle?.digest) {
      const data = new TextEncoder().encode(raw);
      const digest = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < raw.length; i += 1) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `f-${(h >>> 0).toString(16)}`;
  }

  function hasStoredPin() {
    return Boolean(read("master_pin_hash", "") && read("master_pin_salt", ""));
  }

  function getActiveDeviceMemStats() {
    const mems = readJSON("memoria", []);
    let bytes = 0;
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(KEY_PREFIX))
        .forEach((k) => {
          bytes += (k.length + (localStorage.getItem(k) || "").length) * 2;
        });
    } catch {}
    const kb = Math.max(0.4, Math.round((bytes / 1024) * 10) / 10);
    return {
      count: BASE_MEMORIES + mems.length,
      extraCount: mems.length,
      kb
    };
  }

  function loadManagedUsers() {
    const stored = readJSON("master_users", null);
    if (Array.isArray(stored)) return stored;
    writeJSON("master_users", DEFAULT_LOCAL_USERS);
    return DEFAULT_LOCAL_USERS.map((u) => ({ ...u }));
  }

  function saveManagedUsers(list) {
    writeJSON("master_users", list);
  }

  function getAllUsersMerged() {
    const memStats = getActiveDeviceMemStats();
    const ownerEnergy = parseInt($("stat-energy-val")?.textContent || "87", 10) || 87;
    const ownerEntry = {
      id: "owner-local",
      isCurrent: true,
      name: getUserName(),
      plan: read("plan", "pro") === "free" ? "free" : "pro",
      energy: ownerEnergy,
      level: Math.max(1, Math.min(99, Number(read("nivel", "7")) || 7)),
      memCount: memStats.count,
      extraMemCount: memStats.extraCount,
      memKB: memStats.kb,
      blocked: read("usuario_bloqueado", "0") === "1",
      jarvisOff: read("jarvis_apagado", "0") === "1"
    };
    return [ownerEntry, ...loadManagedUsers()];
  }

  const avCore = $("av-core");
  avCore?.addEventListener("click", (e) => {
    if (currentScreen !== "panel" || masterOpen) return;
    e.stopPropagation();
    secretTapCount += 1;
    clearTimeout(secretTapTimer);

    avCore.classList.remove("is-secret-tap");
    void avCore.offsetWidth;
    avCore.classList.add("is-secret-tap");

    if (secretTapCount >= SECRET_TAP_TARGET) {
      resetSecretTap();
      openPinGate(hasStoredPin() ? "verify" : "setup-1");
      return;
    }

    playChime(460 + secretTapCount * 65, 520 + secretTapCount * 85, 0.055);
    vibrate(8);
    secretTapTimer = setTimeout(resetSecretTap, SECRET_TAP_WINDOW_MS);
  });

  document.addEventListener("click", (e) => {
    if (!secretTapCount || currentScreen !== "panel") return;
    if (avCore && avCore.contains(e.target)) return;
    resetSecretTap();
  });

  // ---- PIN Gate ----
  function syncPinDots(shake = false) {
    const wrap = $("pm-pin-dots");
    if (!wrap) return;
    wrap.querySelectorAll("i").forEach((dot, idx) => {
      dot.classList.toggle("is-filled", idx < pinBuffer.length);
    });
    if (shake) {
      wrap.classList.remove("is-shake");
      void wrap.offsetWidth;
      wrap.classList.add("is-shake");
    }
  }

  function setPinError(msg) {
    const el = $("pm-pin-error");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
    } else {
      el.textContent = msg;
      el.hidden = false;
    }
  }

  function syncPinCopy() {
    const title = $("pm-pin-title");
    const sub = $("pm-pin-sub");
    const hint = $("pm-pin-hint");
    if (pinMode === "setup-1") {
      if (title) title.textContent = "Configurar PIN Maestro";
      if (sub) sub.textContent = "Crea tu PIN secreto (4 a 6 dígitos)";
      if (hint) hint.textContent = "Se guarda como hash en este dispositivo";
    } else if (pinMode === "setup-2") {
      if (title) title.textContent = "Confirmar PIN Maestro";
      if (sub) sub.textContent = "Vuelve a escribir el mismo PIN";
      if (hint) hint.textContent = "";
    } else if (pinMode === "change-old") {
      if (title) title.textContent = "Cambiar PIN";
      if (sub) sub.textContent = "Ingresa tu PIN actual";
      if (hint) hint.textContent = "";
    } else if (pinMode === "change-new-1") {
      if (title) title.textContent = "Nuevo PIN Maestro";
      if (sub) sub.textContent = "Elige 4 a 6 dígitos";
      if (hint) hint.textContent = "";
    } else if (pinMode === "change-new-2") {
      if (title) title.textContent = "Confirmar nuevo PIN";
      if (sub) sub.textContent = "Repite el nuevo PIN para guardar";
      if (hint) hint.textContent = "";
    } else {
      if (title) title.textContent = "Acceso del Dueño";
      if (sub) sub.textContent = "Ingresa tu PIN secreto";
      if (hint) hint.textContent = "Solo autorizado para el propietario";
    }
  }

  function checkPinLockout() {
    const remaining = Math.ceil((pinLockUntil - Date.now()) / 1000);
    if (remaining > 0) {
      setPinError(`Demasiados intentos. Espera ${remaining}s.`);
      clearTimeout(pinLockTimer);
      pinLockTimer = setTimeout(checkPinLockout, 1000);
      return true;
    }
    clearTimeout(pinLockTimer);
    return false;
  }

  function openPinGate(mode) {
    closeAllModals();
    pinMode = mode;
    pinBuffer = "";
    pinTempFirst = "";
    setPinError("");
    syncPinCopy();
    syncPinDots(false);
    const gate = $("master-pin-gate");
    if (gate) gate.hidden = false;
    checkPinLockout();
    playChime(320, 620, 0.12);
  }

  function closePinGate() {
    const gate = $("master-pin-gate");
    if (gate) gate.hidden = true;
    pinBuffer = "";
    pinTempFirst = "";
    clearTimeout(pinLockTimer);
    setPinError("");
  }

  async function submitPin() {
    if (pinMode === "verify" || pinMode === "change-old") {
      if (checkPinLockout()) return;
    }

    if (pinBuffer.length < PIN_MIN_LEN) {
      setPinError(`El PIN debe tener entre ${PIN_MIN_LEN} y ${PIN_MAX_LEN} dígitos.`);
      syncPinDots(true);
      return;
    }

    if (pinMode === "setup-1" || pinMode === "change-new-1") {
      pinTempFirst = pinBuffer;
      pinBuffer = "";
      pinMode = pinMode === "setup-1" ? "setup-2" : "change-new-2";
      setPinError("");
      syncPinCopy();
      syncPinDots(false);
      playChime(500, 720, 0.08);
      return;
    }

    if (pinMode === "setup-2" || pinMode === "change-new-2") {
      if (pinBuffer !== pinTempFirst) {
        pinBuffer = "";
        pinTempFirst = "";
        pinMode = pinMode === "setup-2" ? "setup-1" : "change-new-1";
        syncPinCopy();
        syncPinDots(true);
        setPinError("Los PIN no coinciden. Inténtalo de nuevo.");
        return;
      }
      const salt = makeSalt();
      const digest = await hashPin(pinBuffer, salt);
      write("master_pin_salt", salt);
      write("master_pin_hash", digest);
      pinAttempts = 0;
      pinLockUntil = 0;
      const wasChange = pinMode === "change-new-2";
      closePinGate();
      if (!wasChange) {
        openMasterPanel();
        toast("PIN Maestro creado y panel desbloqueado");
      } else {
        toast("PIN Maestro actualizado");
      }
      return;
    }

    const salt = read("master_pin_salt", "");
    const storedHash = read("master_pin_hash", "");
    const candidate = await hashPin(pinBuffer, salt);

    if (candidate !== storedHash) {
      pinBuffer = "";
      pinAttempts += 1;
      syncPinDots(true);
      playChime(240, 140, 0.16);
      vibrate(30);
      if (pinAttempts >= PIN_MAX_ATTEMPTS) {
        pinLockUntil = Date.now() + PIN_LOCKOUT_MS;
        pinAttempts = 0;
        checkPinLockout();
      } else {
        const left = PIN_MAX_ATTEMPTS - pinAttempts;
        setPinError(`PIN incorrecto. Quedan ${left} intento(s).`);
      }
      return;
    }

    pinAttempts = 0;
    pinLockUntil = 0;
    pinBuffer = "";

    if (pinMode === "change-old") {
      pinMode = "change-new-1";
      setPinError("");
      syncPinCopy();
      syncPinDots(false);
      playChime(520, 820, 0.1);
      return;
    }

    closePinGate();
    openMasterPanel();
  }

  function handlePinKey(key) {
    if (key === "back") {
      pinBuffer = pinBuffer.slice(0, -1);
      syncPinDots(false);
      setPinError("");
      return;
    }
    if (key === "ok") {
      submitPin();
      return;
    }
    if (/^\d$/.test(key) && pinBuffer.length < PIN_MAX_LEN) {
      pinBuffer += key;
      syncPinDots(false);
      setPinError("");
      playChime(520, 620, 0.04);
      vibrate(6);
    }
  }

  document.querySelectorAll("[data-pin-key]").forEach((btn) => {
    btn.addEventListener("click", () => handlePinKey(btn.dataset.pinKey));
  });

  $("pm-pin-cancel")?.addEventListener("click", closePinGate);
  $("master-pin-gate")?.addEventListener("click", (e) => {
    if (e.target.id === "master-pin-gate") closePinGate();
  });

  document.addEventListener("keydown", (e) => {
    const gate = $("master-pin-gate");
    if (!gate || gate.hidden) return;
    if (/^\d$/.test(e.key)) handlePinKey(e.key);
    else if (e.key === "Backspace") handlePinKey("back");
    else if (e.key === "Enter") handlePinKey("ok");
    else if (e.key === "Escape") closePinGate();
  });

  function formatAgentMoney(values) {
    const entries = Object.entries(values || {}).filter(([, amount]) => Number(amount) > 0);
    if (!entries.length) return "C$0";
    return entries.map(([currency, amount]) => `${currency === "USD" ? "US$" : "C$"}${Number(amount).toLocaleString("es-NI", { maximumFractionDigits: 2 })}`).join(" · ");
  }

  function agentListRow(title, detail, action = null) {
    const row = document.createElement("article");
    row.className = "pm-agent-row";
    const copy = document.createElement("div");
    copy.className = "pm-agent-copy";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const text = document.createElement("small");
    text.textContent = detail;
    copy.append(heading, text);
    row.append(copy);
    if (action) row.append(action);
    return row;
  }

  let pmAgentDirectory = new Map();
  let pmCompanyAgents = [];
  let pmCompanyMode = "isometric";
  let pmCompanyRotation = -35;
  let pmCompanyTilt = 52;
  let pmCompanyZoom = 0.62;

  function indexAgentDirectory(roots, extras) {
    pmAgentDirectory = new Map();
    pmCompanyAgents = [];
    const visit = (agent) => {
      pmAgentDirectory.set(agent.id, agent);
      if (agent.rango !== "extra_panel") pmCompanyAgents.push(agent);
      (agent.leaders || []).forEach(visit);
      (agent.workers || []).forEach(visit);
    };
    roots.forEach(visit);
    extras.forEach((agent) => pmAgentDirectory.set(agent.id, agent));
    pmCompanyAgents.sort((a, b) => {
      const order = { capitan: 0, lider: 1, trabajador: 2 };
      return order[a.rango] - order[b.rango] || a.area.localeCompare(b.area) || a.nombre.localeCompare(b.nombre);
    });
  }

  function agentProfileButton(agent, label = "FICHA") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pm-agent-state";
    button.textContent = label;
    button.setAttribute("aria-label", `Abrir ficha de ${agent.nombre}`);
    button.addEventListener("click", () => openAgentProfile(agent));
    return button;
  }

  function agentRowActions(agent) {
    const actions = document.createElement("div");
    actions.className = "pm-agent-row-actions";
    actions.append(agentProfileButton(agent));
    if (agent.rango !== "extra_panel") actions.append(agentPauseButton(agent));
    return actions;
  }

  function agentPauseButton(agent) {
    const button = document.createElement("button");
    button.type = "button";
    const paused = agent.estado === "paused";
    const blockedByBoss = !paused && !agent.operativo;
    const action = paused ? "activar" : "pausar";
    button.className = paused || blockedByBoss ? "pm-agent-state is-paused" : "pm-agent-state";
    button.textContent = paused ? "ACTIVAR" : blockedByBoss ? "DETENIDO" : "PAUSAR";
    button.disabled = blockedByBoss;
    if (!blockedByBoss) {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        askPmConfirm(
        paused ? "Activar agente" : "Pausar agente",
        `${paused ? "¿Activar" : "¿Pausar"} ${agent.nombre}? Los cambios solo actualizan su estado en D1.`,
        async () => {
          try {
            await apiRequest(`/api/agents/${encodeURIComponent(agent.id)}/${action}`, { method: "POST", body: "{}" });
            await refreshAgentPanel();
            toast(`${agent.nombre}: ${paused ? "active" : "paused"}`);
          } catch (error) {
            setAgentPanelStatus(error.message, true);
          }
        }
        );
      });
    }
    return button;
  }

  function openAgentProfile(agent) {
    const backdrop = $("pm-agent-profile-backdrop");
    if (!backdrop) return;
    const boss = agent.rango === "extra_panel"
      ? "Panel Maestro"
      : pmAgentDirectory.get(agent.jefe_directo_id)?.nombre || "Dueño · Jacbil";
    $("pm-agent-profile-name").textContent = agent.nombre;
    $("pm-agent-profile-area").textContent = agent.area || "—";
    $("pm-agent-profile-boss").textContent = boss;
    $("pm-agent-profile-task").textContent = agent.tarea_actual || agent.tarea || "Sin tarea asignada";
    $("pm-agent-profile-value").textContent = formatAgentMoney(agent.valor_generado_hoy || {});
    $("pm-agent-profile-status").textContent = agent.rango === "extra_panel" ? "informativo" : agent.estado;
    const toggle = $("pm-agent-profile-toggle");
    if (toggle) {
      toggle.hidden = agent.rango === "extra_panel";
      toggle.dataset.agentId = agent.id;
      toggle.textContent = agent.estado === "paused" ? "ACTIVAR" : "PAUSAR";
      toggle.classList.toggle("is-paused", agent.estado === "paused");
    }
    backdrop.hidden = false;
  }

  function renderAgentTree(roots, extras = []) {
    const host = $("pm-agent-hierarchy");
    if (!host) return;
    host.replaceChildren();
    roots.forEach((captain) => {
      const dept = document.createElement("details");
      dept.className = "pm-agent-department pm-company-tree-root";
      const summary = document.createElement("summary");
      const title = document.createElement("strong");
      title.textContent = `Oficina Principal · ${captain.nombre}`;
      const meta = document.createElement("span");
      const team = [captain, ...(captain.leaders || []), ...(captain.leaders || []).flatMap((leader) => leader.workers || [])];
      meta.textContent = `${team.filter((agent) => agent.operativo).length}/${team.length} activos`;
      summary.append(title, meta);
      dept.append(summary);
      dept.append(agentListRow("Capitán · D1", `${captain.tarea} · ${formatAgentMoney(captain.valor_generado_hoy)}`, agentRowActions(captain)));
      const leadersByArea = new Map();
      (captain.leaders || []).forEach((leader) => {
        if (!leadersByArea.has(leader.area)) leadersByArea.set(leader.area, []);
        leadersByArea.get(leader.area).push(leader);
      });
      leadersByArea.forEach((leaders, area) => {
        const areaGroup = document.createElement("details");
        areaGroup.className = "pm-agent-department pm-company-tree-area";
        const areaSummary = document.createElement("summary");
        const areaName = document.createElement("strong");
        areaName.textContent = area;
        const areaMeta = document.createElement("span");
        areaMeta.textContent = `${leaders.length} gerentes`;
        areaSummary.append(areaName, areaMeta);
        areaGroup.append(areaSummary);
        leaders.forEach((leader) => {
          const group = document.createElement("details");
          group.className = "pm-agent-leader";
          group.dataset.leaderId = leader.id;
          const leaderSummary = document.createElement("summary");
          const leaderName = document.createElement("strong");
          leaderName.textContent = leader.nombre;
          const leaderMeta = document.createElement("span");
          leaderMeta.textContent = `${(leader.workers || []).length} trabajadores`;
          leaderSummary.append(leaderName, leaderMeta);
          leaderSummary.addEventListener("click", () => openAgentProfile(leader));
          group.append(leaderSummary, agentListRow(leader.tarea_actual || leader.tarea, `${formatAgentMoney(leader.valor_generado_hoy)} hoy`, agentRowActions(leader)));
          (leader.workers || []).forEach((worker) => {
            group.append(agentListRow(worker.nombre, `${worker.tarea_actual || worker.tarea} · ${formatAgentMoney(worker.valor_generado_hoy)} hoy`, agentRowActions(worker)));
          });
          areaGroup.append(group);
        });
        dept.append(areaGroup);
      });
      host.append(dept);
    });
    if (extras.length) {
      const panelExtras = document.createElement("details");
      panelExtras.className = "pm-agent-department pm-agent-panel-extras";
      const summary = document.createElement("summary");
      const title = document.createElement("strong");
      title.textContent = `${extras.length} extras del Panel`;
      const note = document.createElement("span");
      note.textContent = "Solo visuales";
      summary.append(title, note);
      panelExtras.append(summary);
      extras.forEach((extra) => {
        panelExtras.append(agentListRow(extra.nombre, extra.tarea, agentProfileButton(extra)));
      });
      host.append(panelExtras);
    }
  }

  function renderCompanyScene(roots, areas, extras) {
    const building = $("pm-company-building");
    if (!building) return;
    building.replaceChildren();
    const captain = roots[0];
    if (!captain) {
      building.append(agentListRow("Sin jerarquía", "Conecta D1 para cargar la oficina."));
      return;
    }

    const captainOffice = document.createElement("div");
    captainOffice.className = "pm-company-captain-office";
    const captainButton = agentProfileButton(captain, "FICHA DEL CAPITÁN");
    captainButton.classList.add("pm-company-agent", "pm-company-agent-captain");
    const captainLabel = document.createElement("span");
    captainLabel.textContent = "OFICINA PRINCIPAL";
    captainOffice.append(captainLabel, captainButton);
    building.append(captainOffice);

    const leadersByArea = new Map();
    (captain.leaders || []).forEach((leader) => {
      if (!leadersByArea.has(leader.area)) leadersByArea.set(leader.area, []);
      leadersByArea.get(leader.area).push(leader);
    });
    const floor = document.createElement("div");
    floor.className = "pm-company-floor";
    areas.forEach((area) => {
      const areaCard = document.createElement("article");
      areaCard.className = "pm-company-area-building";
      areaCard.dataset.sceneArea = area.id;
      const heading = document.createElement("header");
      heading.innerHTML = `<strong></strong><span></span>`;
      heading.querySelector("strong").textContent = area.area;
      heading.querySelector("span").textContent = `${area.lideres} gerencias · ${area.trabajadores} cubículos`;
      const leaders = document.createElement("div");
      leaders.className = "pm-company-leader-grid";
      (leadersByArea.get(area.area) || []).forEach((leader) => {
        const leaderOffice = document.createElement("section");
        leaderOffice.className = "pm-company-leader-office";
        const leaderButton = agentProfileButton(leader, "ABRIR");
        leaderButton.classList.add("pm-company-agent", "pm-company-agent-leader");
        leaderButton.addEventListener("click", () => leaderOffice.classList.toggle("is-expanded"));
        const leaderName = document.createElement("strong");
        leaderName.textContent = leader.nombre;
        const leaderCount = document.createElement("small");
        leaderCount.textContent = `${(leader.workers || []).length} trabajadores`;
        leaderButton.replaceChildren(leaderName, leaderCount);
        const workers = document.createElement("div");
        workers.className = "pm-company-cubicles";
        (leader.workers || []).forEach((worker) => {
          const button = agentProfileButton(worker, worker.nombre.match(/\d+/)?.[0] || "W");
          button.classList.add("pm-company-agent", "pm-company-agent-worker");
          button.title = worker.nombre;
          workers.append(button);
        });
        leaderOffice.append(leaderButton, workers);
        leaders.append(leaderOffice);
      });
      areaCard.append(heading, leaders);
      floor.append(areaCard);
    });
    building.append(floor);

    const support = document.createElement("section");
    support.className = "pm-company-support-floor";
    const supportHeading = document.createElement("strong");
    supportHeading.textContent = `${extras.length} auxiliares visuales del Panel`;
    const supportList = document.createElement("div");
    supportList.className = "pm-company-support-list";
    extras.forEach((extra) => {
      const button = agentProfileButton(extra, extra.nombre.slice(-2));
      button.classList.add("pm-company-agent", "pm-company-agent-extra");
      button.title = extra.nombre;
      supportList.append(button);
    });
    support.append(supportHeading, supportList);
    building.append(support);
    updateCompanyCounters(roots, areas, extras);
    applyCompanyTransform();
  }

  function updateCompanyCounters(roots, areas, extras) {
    const leaders = roots.reduce((sum, root) => sum + (root.leaders || []).length, 0);
    const workers = roots.reduce((sum, root) => sum + (root.leaders || []).reduce((n, leader) => n + (leader.workers || []).length, 0), 0);
    if ($("pm-count-captains")) $("pm-count-captains").textContent = String(roots.length);
    if ($("pm-count-leaders")) $("pm-count-leaders").textContent = String(leaders);
    if ($("pm-count-workers")) $("pm-count-workers").textContent = String(workers);
    if ($("pm-count-total")) $("pm-count-total").textContent = String(roots.length + leaders + workers + extras.length);
    if ($("pm-company-view-total")) $("pm-company-view-total").textContent = `${roots.length + leaders + workers} en D1 + ${extras.length} del Panel`;
  }

  function renderCompanyAreas(areas) {
    const host = $("pm-company-area-list");
    if (!host) return;
    host.replaceChildren();
    areas.forEach((area) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "pm-company-area-summary";
      card.dataset.areaCard = area.id;
      const title = document.createElement("strong");
      title.textContent = area.area;
      const counts = document.createElement("span");
      counts.textContent = `${area.lideres} líderes · ${area.trabajadores} trabajadores`;
      const active = document.createElement("small");
      active.textContent = `${area.agentes_activos}/${area.lideres + area.trabajadores} operativos`;
      card.append(title, counts, active);
      card.addEventListener("click", () => {
        const target = [...document.querySelectorAll("[data-scene-area]")].find((item) => item.dataset.sceneArea === area.id);
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
        target?.classList.add("is-highlighted");
        window.setTimeout(() => target?.classList.remove("is-highlighted"), 1400);
      });
      host.append(card);
    });
  }

  function renderAgentColleagues(filter = "") {
    const host = $("pm-agent-colleague-list");
    if (!host) return;
    host.replaceChildren();
    const normalized = filter.trim().toLocaleLowerCase("es");
    const matches = pmCompanyAgents.filter((agent) => [
      agent.nombre, agent.area, agent.tarea, agent.rango
    ].some((value) => String(value || "").toLocaleLowerCase("es").includes(normalized)));
    if (!matches.length) {
      host.append(agentListRow("Sin resultados", "Prueba con otro nombre, área o tarea."));
      return;
    }
    matches.forEach((agent) => {
      const boss = pmAgentDirectory.get(agent.jefe_directo_id)?.nombre || "Dueño · Jacbil";
      host.append(agentListRow(
        agent.nombre,
        `${agent.area} · ${agent.rango} · Jefe: ${boss} · ${formatAgentMoney(agent.valor_generado_hoy)} hoy`,
        agentRowActions(agent)
      ));
    });
  }

  function applyCompanyTransform() {
    const world = $("pm-company-world");
    if (!world) return;
    world.dataset.mode = pmCompanyMode;
    const viewport = $("pm-company-viewport");
    if (viewport) viewport.style.touchAction = pmCompanyMode === "floor" ? "pan-y" : "none";
    if (viewport && !world.dataset.zoomed) {
      pmCompanyZoom = Math.min(0.82, Math.max(0.3, viewport.clientWidth / 880));
      world.dataset.zoomed = "true";
    }
    const tilt = pmCompanyMode === "floor" ? 0 : pmCompanyTilt;
    const rotation = pmCompanyMode === "floor" ? 0 : pmCompanyRotation;
    world.style.transform = `translate(-50%, -50%) perspective(1300px) rotateX(${tilt}deg) rotateZ(${rotation}deg) scale(${pmCompanyZoom})`;
  }

  function setupCompanyControls() {
    document.querySelectorAll("[data-pm-side]").forEach((button) => {
      button.addEventListener("click", () => {
        const targetId = button.dataset.pmSide;
        const target = targetId ? $(targetId) : null;
        if (targetId === "pm-dashboard") {
          target?.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          let parent = target;
          while (parent) {
            if (parent.tagName === "DETAILS") parent.open = true;
            parent = parent.parentElement;
          }
          if (targetId === "pm-agent-hierarchy") {
            target?.querySelectorAll(".pm-company-tree-root, .pm-company-tree-area").forEach((item) => { item.open = true; });
          }
          target?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        document.querySelectorAll("[data-pm-side]").forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          if (active) item.setAttribute("aria-current", "page");
          else item.removeAttribute("aria-current");
        });
      });
    });
    document.querySelectorAll("[data-company-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        pmCompanyMode = button.dataset.companyMode === "floor" ? "floor" : "isometric";
        document.querySelectorAll("[data-company-mode]").forEach((item) => item.classList.toggle("is-active", item === button));
        applyCompanyTransform();
      });
    });
    document.querySelectorAll("[data-company-zoom]").forEach((button) => {
      button.addEventListener("click", () => {
        if (pmCompanyMode === "floor") return;
        pmCompanyZoom = Math.max(0.3, Math.min(1.35, pmCompanyZoom + (button.dataset.companyZoom === "in" ? 0.1 : -0.1)));
        const world = $("pm-company-world");
        if (world) world.dataset.zoomed = "true";
        applyCompanyTransform();
      });
    });
    const viewport = $("pm-company-viewport");
    viewport?.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return;
      viewport.setPointerCapture(event.pointerId);
      viewport.dataset.dragX = String(event.clientX);
      viewport.dataset.dragY = String(event.clientY);
      viewport.dataset.dragRotation = String(pmCompanyRotation);
      viewport.dataset.dragTilt = String(pmCompanyTilt);
      viewport.classList.add("is-dragging");
    });
    viewport?.addEventListener("pointermove", (event) => {
      if (!viewport.classList.contains("is-dragging")) return;
      const dx = event.clientX - Number(viewport.dataset.dragX || 0);
      const dy = event.clientY - Number(viewport.dataset.dragY || 0);
      pmCompanyRotation = Number(viewport.dataset.dragRotation || -35) + dx * 0.35;
      pmCompanyTilt = Math.max(28, Math.min(68, Number(viewport.dataset.dragTilt || 52) - dy * 0.22));
      applyCompanyTransform();
    });
    const releaseDrag = () => viewport?.classList.remove("is-dragging");
    viewport?.addEventListener("pointerup", releaseDrag);
    viewport?.addEventListener("pointercancel", releaseDrag);
    viewport?.addEventListener("wheel", (event) => {
      if (pmCompanyMode === "floor") return;
      event.preventDefault();
      pmCompanyZoom = Math.max(0.34, Math.min(1.35, pmCompanyZoom + (event.deltaY < 0 ? 0.06 : -0.06)));
      const world = $("pm-company-world");
      if (world) world.dataset.zoomed = "true";
      applyCompanyTransform();
    }, { passive: false });

    $("pm-agent-search")?.addEventListener("input", (event) => renderAgentColleagues(event.currentTarget.value));
    $("pm-agent-profile-close")?.addEventListener("click", () => { $("pm-agent-profile-backdrop").hidden = true; });
    $("pm-agent-profile-backdrop")?.addEventListener("click", (event) => {
      if (event.target === event.currentTarget) event.currentTarget.hidden = true;
    });
    $("pm-agent-profile-toggle")?.addEventListener("click", () => {
      const button = $("pm-agent-profile-toggle");
      const agent = pmAgentDirectory.get(button?.dataset.agentId);
      if (!agent) return;
      const paused = agent.estado === "paused";
      askPmConfirm(
        paused ? "Activar agente" : "Pausar agente",
        `${paused ? "¿Activar" : "¿Pausar"} ${agent.nombre}? El cambio solo actualiza su estado en D1.`,
        async () => {
          try {
            await apiRequest(`/api/agents/${encodeURIComponent(agent.id)}/${paused ? "activar" : "pausar"}`, { method: "POST", body: "{}" });
            $("pm-agent-profile-backdrop").hidden = true;
            await refreshAgentPanel();
            toast(`${agent.nombre}: ${paused ? "active" : "paused"}`);
          } catch (error) { setAgentPanelStatus(error.message, true); }
        }
      );
    });
  }

  function setAgentPanelStatus(message, isError = false) {
    const el = $("pm-agent-status");
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-error", isError);
  }

  async function populateAgentFinanceContacts(agentData) {
    await loadRemoteContacts();
    const contactSelect = $("pm-finance-contact");
    if (contactSelect) {
      const chosen = contactSelect.value;
      contactSelect.replaceChildren(new Option("Contacto (necesario para deuda)", ""));
      remoteContacts.forEach((contact) => contactSelect.add(new Option(`${contact.name} · ${contact.phone}`, String(contact.id))));
      if ([...contactSelect.options].some((option) => option.value === chosen)) contactSelect.value = chosen;
    }
    const agentSelect = $("pm-finance-agent");
    if (agentSelect) {
      const chosen = agentSelect.value;
      const workers = (agentData.jerarquia || []).flatMap((captain) => (captain.leaders || []).flatMap((leader) => leader.workers || []));
      agentSelect.replaceChildren(new Option("Atribución de ingreso (opcional)", ""));
      workers.forEach((worker) => agentSelect.add(new Option(`${worker.nombre} · ${worker.area}`, worker.id)));
      if ([...agentSelect.options].some((option) => option.value === chosen)) agentSelect.value = chosen;
    }
  }

  function renderAgentProposals(proposals) {
    const host = $("pm-agent-proposals");
    if (!host) return;
    host.replaceChildren();
    if (!proposals.length) {
      host.append(agentListRow("Nada pendiente", "No hay borradores ni ideas esperando aprobación."));
      return;
    }
    proposals.forEach((proposal) => {
      const detail = [proposal.tipo.toUpperCase(), proposal.contact_name, proposal.contenido].filter(Boolean).join(" · ");
      const actions = document.createElement("div");
      actions.className = "pm-agent-decision";
      ["aprobar", "rechazar"].forEach((decision) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = decision === "aprobar" ? "pm-agent-state" : "pm-agent-state is-paused";
        button.textContent = decision === "aprobar" ? "SÍ" : "NO";
        button.addEventListener("click", () => askPmConfirm(
          decision === "aprobar" ? "Aprobar propuesta" : "Rechazar propuesta",
          `${decision === "aprobar" ? "Aprobar" : "Rechazar"}: ${proposal.titulo}. La decisión no envía mensajes externos.`,
          async () => {
            try {
              await apiRequest(`/api/agents/propuestas/${proposal.id}/${decision}`, { method: "POST", body: "{}" });
              await refreshAgentPanel();
            } catch (error) { setAgentPanelStatus(error.message, true); }
          }
        ));
        actions.append(button);
      });
      host.append(agentListRow(proposal.titulo, detail, actions));
    });
  }

  function renderAgentReports(reports) {
    const host = $("pm-agent-reports");
    if (!host) return;
    host.replaceChildren();
    if (!reports.length) {
      host.append(agentListRow("Sin resúmenes programados", "Los reportes aparecerán aquí cuando se ejecute la programación diaria del Worker."));
      return;
    }
    reports.forEach((report) => {
      let detail = report.summary;
      try {
        const parsed = JSON.parse(report.summary);
        detail = (parsed.resumen || []).join(" · ");
      } catch {}
      host.append(agentListRow(`${report.slot === "manana" ? "07:00" : "21:00"} · ${report.report_date}`, detail));
    });
  }

  async function refreshAgentPanel() {
    setAgentPanelStatus("Sincronizando la jerarquía D1 y los extras visuales del Panel…");
    try {
      const data = await apiRequest("/api/agents/jerarquia");
      const brief = $("pm-ceo-brief");
      if (brief) {
        brief.replaceChildren();
        (data.resumen || []).slice(0, 3).forEach((item) => {
          const li = document.createElement("li");
          li.textContent = item;
          brief.append(li);
        });
      }
      if ($("pm-stat-total")) $("pm-stat-total").textContent = formatAgentMoney(data.ingresos_hoy);
      if ($("pm-stat-pro")) $("pm-stat-pro").textContent = formatAgentMoney(data.por_cobrar);
      if ($("pm-stat-free")) $("pm-stat-free").textContent = String((data.recordatorios_pendientes || 0) + (data.propuestas || []).length);
      if ($("pm-stat-blocked")) $("pm-stat-blocked").textContent = String(data.agentes_activos || 0);
      if ($("pm-proposal-count")) $("pm-proposal-count").textContent = String((data.propuestas || []).length);
      if ($("pm-summary-mem")) $("pm-summary-mem").textContent = `${data.agentes_total} en D1 + ${(data.extras_panel || []).length} extras del Panel · ${data.agentes_pausados} detenidos`;
      if ($("pm-summary-on")) $("pm-summary-on").textContent = `${(data.propuestas || []).length} aprobaciones pendientes`;
      if ($("pm-globe-pill")) $("pm-globe-pill").textContent = `${data.agentes_total_panel || data.agentes_total} roles · ${data.agentes_total} en D1`;
      if ($("pm-bar-total")) $("pm-bar-total").style.width = data.agentes_total ? "100%" : "0%";
      if ($("pm-bar-pro")) $("pm-bar-pro").style.width = `${data.agentes_total ? Math.round((data.agentes_pausados / data.agentes_total) * 100) : 0}%`;
      if ($("pm-bar-free")) $("pm-bar-free").style.width = `${Math.min(100, (data.recordatorios_pendientes || 0) * 8)}%`;
      if ($("pm-bar-blocked")) $("pm-bar-blocked").style.width = `${data.agentes_total ? Math.round((data.agentes_activos / data.agentes_total) * 100) : 0}%`;
      window.jarvisMasterFX?.updateTelemetry?.({
        total: data.agentes_total,
        pro: data.propuestas?.length || 0,
        free: data.recordatorios_pendientes || 0,
        blocked: data.agentes_pausados || 0,
        activeJarvis: data.agentes_activos || 0,
        avgEnergy: data.agentes_total ? Math.round((data.agentes_activos / data.agentes_total) * 100) : 0,
        totalMemItems: data.actividad?.mensajes || 0,
        totalMemKB: data.valor_generado || 0,
        healthPct: data.agentes_total ? Math.round((data.agentes_activos / data.agentes_total) * 100) : 0,
        memPct: Math.min(98, Math.max(12, data.propuestas?.length || 12)),
        energyPct: data.agentes_total ? Math.round((data.agentes_activos / data.agentes_total) * 100) : 0
      });
      indexAgentDirectory(data.jerarquia || [], data.extras_panel || []);
      renderAgentProposals(data.propuestas || []);
      renderAgentTree(data.jerarquia || [], data.extras_panel || []);
      renderCompanyScene(data.jerarquia || [], data.areas || [], data.extras_panel || []);
      renderCompanyAreas(data.areas || []);
      renderAgentColleagues($("pm-agent-search")?.value || "");
      renderAgentReports(data.reportes || []);
      const captains = $("pm-captain-reports");
      if (captains) {
        captains.replaceChildren();
        (data.reportes_areas || []).forEach((area) => captains.append(agentListRow(
          `${area.area} · ${area.lideres} líderes / ${area.trabajadores} trabajadores`,
          `${area.reporte} · ${area.agentes_activos}/${area.lideres + area.trabajadores} operativos`
        )));
      }
      const reminders = $("pm-agent-reminders");
      if (reminders) {
        reminders.replaceChildren();
        if (!(data.recordatorios_manana || []).length) reminders.append(agentListRow("Nada vence mañana", "No se genera aviso para el mismo día."));
        (data.recordatorios_manana || []).forEach((reminder) => reminders.append(agentListRow(reminder.title, reminder.due_at || "Mañana")));
      }
      const finances = $("pm-finance-entries");
      if (finances) {
        finances.replaceChildren();
        if (!(data.cuentas_por_cobrar || []).length) finances.append(agentListRow("Sin cuentas pendientes", "Las cuentas por cobrar aparecerán aquí."));
        (data.cuentas_por_cobrar || []).forEach((entry) => {
          const paid = document.createElement("button");
          paid.type = "button";
          paid.className = "pm-agent-state";
          paid.textContent = "COBRADO";
          paid.addEventListener("click", async () => {
            try {
              await apiRequest(`/api/agents/finanzas/${entry.id}/pagar`, { method: "POST", body: "{}" });
              await refreshAgentPanel();
              toast("Cuenta marcada como pagada");
            } catch (error) { setAgentPanelStatus(error.message, true); }
          });
          finances.append(agentListRow(
            `${entry.contact_name || "Cuenta por cobrar"} · ${formatAgentMoney({ [entry.currency]: entry.amount })}`,
            `${entry.description}${entry.due_at ? ` · vence ${entry.due_at}` : ""}`,
            paid
          ));
        });
      }
      await populateAgentFinanceContacts(data);
      setAgentPanelStatus(`JARVIS CEO: 3 prioridades · 1 capitán, 22 líderes y 77 trabajadores en D1 · ${(data.extras_panel || []).length} auxiliares visuales. Ninguna acción externa se ejecuta sin aprobación.`);
    } catch (error) {
      setAgentPanelStatus(error.message, true);
    }
  }

  setupCompanyControls();
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("pm-agent-profile-backdrop") && !$("pm-agent-profile-backdrop").hidden) {
      $("pm-agent-profile-backdrop").hidden = true;
    }
  });

  $("pm-connect-worker")?.addEventListener("click", () => openModal("modal-api"));
  $("pm-approve-all")?.addEventListener("click", () => {
    const count = Number($("pm-proposal-count")?.textContent || 0);
    if (!count) {
      toast("No hay propuestas pendientes");
      return;
    }
    askPmConfirm(
      "Aprobar todo",
      `¿Aprobar ${count} propuesta(s)? Esto registra tu aprobación; no entrega mensajes a servicios externos.`,
      async () => {
        try {
          const result = await apiRequest("/api/agents/aprobar-todo", { method: "POST", body: "{}" });
          await refreshAgentPanel();
          toast(`${result.aprobadas || 0} propuestas aprobadas`);
        } catch (error) { setAgentPanelStatus(error.message, true); }
      }
    );
  });

  $("pm-finance-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const kind = $("pm-finance-kind")?.value || "";
    const amount = Number($("pm-finance-amount")?.value || 0);
    const contactId = Number($("pm-finance-contact")?.value || 0);
    const description = $("pm-finance-description")?.value.trim() || "";
    if (kind === "receivable" && !contactId) {
      setAgentPanelStatus("Selecciona el contacto que debe el pago.", true);
      return;
    }
    try {
      await apiRequest("/api/agents/finanzas", {
        method: "POST",
        body: JSON.stringify({
          kind,
          amount,
          contact_id: contactId || null,
          agent_id: $("pm-finance-agent")?.value || null,
          currency: $("pm-finance-currency")?.value || "NIO",
          description,
          due_at: $("pm-finance-due")?.value || ""
        })
      });
      $("pm-finance-form").reset();
      await refreshAgentPanel();
      toast(kind === "income" ? "Ingreso registrado" : "Cuenta por cobrar registrada");
    } catch (error) { setAgentPanelStatus(error.message, true); }
  });

  // ---- Panel Maestro ----
  function openMasterPanel() {
    const panel = $("panel-maestro");
    const shell = $("app-shell");
    if (!panel) return;
    masterOpen = true;
    panel.hidden = false;
    if (shell) shell.classList.add("is-master-mode");
    const scroll = panel.querySelector(".pm-scroll");
    if (scroll) scroll.scrollTop = 0;
    refreshAgentPanel();
    window.jarvisMasterFX?.start?.();
    window.jarvisMasterFX?.pulse?.();
    playChime(340, 880, 0.22);
    vibrate(20);
    window.jarvisFX?.pulse?.(0.5, 0.22);
  }

  function closeMasterPanel() {
    const panel = $("panel-maestro");
    const shell = $("app-shell");
    const addForm = $("pm-add-form");
    const confirmBd = $("pm-confirm-backdrop");
    masterOpen = false;
    pmConfirmAction = null;
    window.jarvisMasterFX?.stop?.();
    if (addForm) addForm.hidden = true;
    if (confirmBd) confirmBd.hidden = true;
    if (panel) panel.hidden = true;
    if (shell) shell.classList.remove("is-master-mode");
    syncPanelStats();
    resetSecretTap();
    goTo("panel", true);
    playChime(420, 240, 0.12);
  }

  function askPmConfirm(title, desc, action) {
    pmConfirmAction = action;
    const bd = $("pm-confirm-backdrop");
    const t = $("pm-confirm-title");
    const d = $("pm-confirm-desc");
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    if (bd) bd.hidden = false;
  }

  $("pm-confirm-cancel")?.addEventListener("click", () => {
    pmConfirmAction = null;
    const bd = $("pm-confirm-backdrop");
    if (bd) bd.hidden = true;
  });

  $("pm-confirm-ok")?.addEventListener("click", () => {
    const fn = pmConfirmAction;
    pmConfirmAction = null;
    const bd = $("pm-confirm-backdrop");
    if (bd) bd.hidden = true;
    if (fn) fn();
  });

  function updateUserRecord(id, patchFn) {
    if (id === "owner-local") {
      const current = getAllUsersMerged()[0];
      const next = patchFn({ ...current });
      write("nivel", String(Math.max(1, Math.min(99, next.level))));
      write("plan", next.plan === "free" ? "free" : "pro");
      write("usuario_bloqueado", next.blocked ? "1" : "0");
      write("jarvis_apagado", next.jarvisOff ? "1" : "0");
      syncPanelStats();
    } else {
      const list = loadManagedUsers();
      const idx = list.findIndex((u) => u.id === id);
      if (idx === -1) return;
      list[idx] = patchFn({ ...list[idx] });
      saveManagedUsers(list);
    }
    renderMasterPanel();
  }

  function clearUserMemory(user) {
    if (user.isCurrent) {
      writeJSON("memoria", []);
      syncPanelStats();
      renderMemories();
      toast(`Memoria extra borrada para ${user.name}`);
    } else {
      updateUserRecord(user.id, (u) => ({ ...u, memCount: 0, memKB: 0 }));
      toast(`Memoria borrada para ${user.name}`);
      return;
    }
    renderMasterPanel();
  }

  function deleteUserRecord(id) {
    const list = loadManagedUsers().filter((u) => u.id !== id);
    saveManagedUsers(list);
    renderMasterPanel();
    toast("Usuario eliminado del registro local");
  }

  function makeTag(text, cls) {
    const s = document.createElement("span");
    s.className = `pm-tag ${cls}`;
    s.textContent = text;
    return s;
  }

  function getUserInitials(name) {
    const parts = (name || "J").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }

  function renderMasterPanel() {
    const all = getAllUsersMerged();
    const total = all.length;
    const proCount = all.filter((u) => u.plan === "pro").length;
    const freeCount = total - proCount;
    const blockedCount = all.filter((u) => u.blocked).length;
    const activeJarvisCount = all.filter((u) => !u.jarvisOff && !u.blocked).length;
    const totalMemItems = all.reduce((sum, u) => sum + (Number(u.memCount) || 0), 0);
    const totalMemKB = Math.round(all.reduce((sum, u) => sum + (Number(u.memKB) || 0), 0) * 10) / 10;
    const avgEnergy = total
      ? Math.round(all.reduce((sum, u) => sum + Math.max(0, Math.min(100, Number(u.energy) || 0)), 0) / total)
      : 0;
    const healthPct = total ? Math.round((activeJarvisCount / total) * 100) : 100;
    const memPct = Math.min(98, Math.max(12, Math.round((totalMemKB / Math.max(60, total * 20)) * 100)));

    if ($("pm-stat-total")) $("pm-stat-total").textContent = String(total);
    if ($("pm-stat-pro")) $("pm-stat-pro").textContent = String(proCount);
    if ($("pm-stat-free")) $("pm-stat-free").textContent = String(freeCount);
    if ($("pm-stat-blocked")) $("pm-stat-blocked").textContent = String(blockedCount);
    if ($("pm-summary-mem")) $("pm-summary-mem").textContent = `Memoria: ${totalMemItems} ítems · ${totalMemKB} KB`;
    if ($("pm-summary-on")) $("pm-summary-on").textContent = `JARVIS activos: ${activeJarvisCount}/${total}`;

    const pctOf = (n) => (total ? `${Math.max(8, Math.round((n / total) * 100))}%` : "0%");
    if ($("pm-bar-total")) $("pm-bar-total").style.width = total ? "100%" : "0%";
    if ($("pm-bar-pro")) $("pm-bar-pro").style.width = proCount ? pctOf(proCount) : "0%";
    if ($("pm-bar-free")) $("pm-bar-free").style.width = freeCount ? pctOf(freeCount) : "0%";
    if ($("pm-bar-blocked")) $("pm-bar-blocked").style.width = blockedCount ? pctOf(blockedCount) : "0%";

    window.jarvisMasterFX?.updateTelemetry?.({
      total,
      pro: proCount,
      free: freeCount,
      blocked: blockedCount,
      activeJarvis: activeJarvisCount,
      avgEnergy,
      totalMemItems,
      totalMemKB,
      healthPct,
      memPct,
      energyPct: avgEnergy
    });

    const q = pmSearch.trim().toLowerCase();
    const filtered = all.filter((u) => {
      if (pmFilter === "pro" && u.plan !== "pro") return false;
      if (pmFilter === "free" && u.plan !== "free") return false;
      if (pmFilter === "blocked" && !u.blocked) return false;
      if (q && !u.name.toLowerCase().includes(q)) return false;
      return true;
    });

    if ($("pm-users-count")) {
      $("pm-users-count").textContent = `${filtered.length} de ${total}`;
    }

    const listEl = $("pm-users-list");
    if (!listEl) return;
    listEl.textContent = "";

    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "pm-empty";
      empty.textContent = "No hay usuarios con ese filtro.";
      listEl.append(empty);
      return;
    }

    const ownerPhoto = read("foto", "");

    filtered.forEach((u) => {
      const card = document.createElement("article");
      card.className = `pm-user-card${u.plan === "pro" ? " is-pro" : " is-free"}${u.blocked ? " is-blocked" : ""}`;

      // Top row: avatar orb + identity + live status + optional delete
      const top = document.createElement("div");
      top.className = "pm-user-top";

      const avatarWrap = document.createElement("div");
      avatarWrap.className = `pm-u-avatar${u.plan === "pro" ? " is-pro" : ""}${u.blocked ? " is-blocked" : ""}`;
      if (u.isCurrent && ownerPhoto) {
        const img = document.createElement("img");
        img.src = ownerPhoto;
        img.alt = u.name;
        avatarWrap.append(img);
      } else {
        const mono = document.createElement("span");
        mono.textContent = getUserInitials(u.name);
        avatarWrap.append(mono);
      }
      if (u.plan === "pro" && !u.blocked) {
        const crown = document.createElement("i");
        crown.className = "pm-u-crown";
        crown.setAttribute("aria-hidden", "true");
        crown.innerHTML = `<svg viewBox="0 0 24 24"><path d="M3 18h18l-1.5-10-4.5 4L12 5l-3 7-4.5-4z"/></svg>`;
        avatarWrap.append(crown);
      }

      const idWrap = document.createElement("div");
      idWrap.className = "pm-user-id";
      const nameRow = document.createElement("div");
      nameRow.className = "pm-user-name-row";
      const nameStrong = document.createElement("strong");
      nameStrong.textContent = u.name;
      nameRow.append(nameStrong);
      if (u.isCurrent) nameRow.append(makeTag("TÚ", "pm-tag-you"));
      nameRow.append(makeTag(u.plan === "pro" ? "PRO" : "GRATIS", u.plan === "pro" ? "pm-tag-pro" : "pm-tag-free"));
      if (u.jarvisOff && !u.blocked) nameRow.append(makeTag("OFF", "pm-tag-off"));
      idWrap.append(nameRow);

      const handleLine = document.createElement("span");
      handleLine.className = "pm-user-handle";
      const slug = (u.name || "usuario")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "usuario";
      handleLine.textContent = `${slug}@jarvis`;
      idWrap.append(handleLine);

      const rightWrap = document.createElement("div");
      rightWrap.className = "pm-user-right";

      const statusBadge = document.createElement("span");
      if (u.blocked) {
        statusBadge.className = "pm-u-status is-blocked";
        statusBadge.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Bloqueado`;
      } else if (u.jarvisOff) {
        statusBadge.className = "pm-u-status is-off";
        statusBadge.innerHTML = `<i></i>Apagado`;
      } else {
        statusBadge.className = "pm-u-status is-ok";
        statusBadge.innerHTML = `<i></i>Activo`;
      }
      rightWrap.append(statusBadge);

      if (!u.isCurrent) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "pm-del-user";
        delBtn.textContent = "×";
        delBtn.setAttribute("aria-label", `Eliminar ${u.name}`);
        delBtn.onclick = () => askPmConfirm(
          "Eliminar usuario",
          `¿Quitar a "${u.name}" del registro local?`,
          () => deleteUserRecord(u.id)
        );
        rightWrap.append(delBtn);
      }

      top.append(avatarWrap, idWrap, rightWrap);

      // Holographic telemetry meters row (Memoria / Energía / Nivel)
      const memPctUser = Math.min(100, Math.max(4, Math.round(((Number(u.memCount) || 0) / 140) * 100)));
      const energyPctUser = Math.min(100, Math.max(0, Number(u.energy) || 0));
      const lvlPctUser = Math.min(100, Math.max(6, Math.round(((Number(u.level) || 1) / 12) * 100)));

      const metrics = document.createElement("div");
      metrics.className = "pm-user-metrics";
      const mMem = document.createElement("div");
      mMem.className = "pm-metric pm-m-blue";
      mMem.innerHTML = `
        <div class="pm-m-top">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-5 0"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 5 0"/><path d="M7 8a3 3 0 0 0 0 6M17 8a3 3 0 0 1 0 6"/></svg>
          <span>Memoria</span>
          <strong>${u.memCount}</strong>
        </div>
        <div class="pm-m-bar"><b style="width:${memPctUser}%"></b></div>
        <small>${u.memKB} KB</small>
      `;

      const mEn = document.createElement("div");
      mEn.className = "pm-metric pm-m-gold";
      mEn.innerHTML = `
        <div class="pm-m-top">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 3 14h8l-1 8 10-12h-8z"/></svg>
          <span>Energía</span>
          <strong>${energyPctUser}%</strong>
        </div>
        <div class="pm-m-bar"><b style="width:${energyPctUser}%"></b></div>
        <small>Reactor</small>
      `;

      const mLv = document.createElement("div");
      mLv.className = "pm-metric pm-m-level";
      mLv.innerHTML = `
        <div class="pm-m-top">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20v-5M10 20v-9M16 20V7M22 20V4"/></svg>
          <span>Nivel</span>
          <strong>Nv. ${u.level}</strong>
        </div>
        <div class="pm-m-bar"><b style="width:${lvlPctUser}%"></b></div>
        <small>${u.plan === "pro" ? "PRO" : "Base"}</small>
      `;
      metrics.append(mMem, mEn, mLv);

      // Owner controls
      const actions = document.createElement("div");
      actions.className = "pm-user-actions";

      const btnBlock = document.createElement("button");
      btnBlock.type = "button";
      btnBlock.className = `pm-ctrl-btn ${u.blocked ? "pm-ctrl-ok" : "pm-ctrl-danger"}`;
      btnBlock.textContent = u.blocked ? "Desbloquear" : "Bloquear";
      btnBlock.onclick = () => {
        const applyBlock = () => {
          updateUserRecord(u.id, (rec) => ({ ...rec, blocked: !rec.blocked }));
          window.jarvisMasterFX?.pulse?.();
          toast(u.blocked ? `${u.name} desbloqueado` : `${u.name} bloqueado`);
        };
        if (u.isCurrent && !u.blocked) {
          askPmConfirm("Bloquear tu propio perfil", "¿Seguro que deseas marcar como bloqueado el usuario activo de este dispositivo?", applyBlock);
        } else {
          applyBlock();
        }
      };

      const btnPower = document.createElement("button");
      btnPower.type = "button";
      btnPower.className = `pm-ctrl-btn ${u.jarvisOff ? "pm-ctrl-ok" : "pm-ctrl-danger"}`;
      btnPower.textContent = u.jarvisOff ? "Encender JARVIS" : "Apagar JARVIS";
      btnPower.onclick = () => {
        const applyPower = () => {
          updateUserRecord(u.id, (rec) => ({ ...rec, jarvisOff: !rec.jarvisOff }));
          window.jarvisMasterFX?.pulse?.();
          toast(u.jarvisOff ? `JARVIS encendido para ${u.name}` : `JARVIS apagado para ${u.name}`);
        };
        if (u.isCurrent && !u.jarvisOff) {
          askPmConfirm("Apagar JARVIS", "¿Apagar las respuestas de JARVIS para este usuario activo?", applyPower);
        } else {
          applyPower();
        }
      };

      const btnPlan = document.createElement("button");
      btnPlan.type = "button";
      btnPlan.className = `pm-ctrl-btn ${u.plan === "pro" ? "" : "pm-ctrl-pro"}`;
      btnPlan.textContent = u.plan === "pro" ? "Pasar a Gratis" : "Dar PRO gratis";
      btnPlan.onclick = () => {
        updateUserRecord(u.id, (rec) => ({ ...rec, plan: rec.plan === "pro" ? "free" : "pro" }));
        window.jarvisMasterFX?.pulse?.();
        toast(u.plan === "pro" ? `${u.name} pasó a plan Gratis` : `${u.name} ahora tiene PRO gratis`);
      };

      const btnWipe = document.createElement("button");
      btnWipe.type = "button";
      btnWipe.className = "pm-ctrl-btn pm-ctrl-danger";
      btnWipe.textContent = "Borrar memoria";
      btnWipe.onclick = () => askPmConfirm(
        "Borrar memoria",
        u.isCurrent
          ? `¿Borrar todos los recuerdos guardados de ${u.name} en este dispositivo?`
          : `¿Reiniciar la memoria registrada de ${u.name} a 0?`,
        () => clearUserMemory(u)
      );

      const stepper = document.createElement("div");
      stepper.className = "pm-lvl-stepper";
      const sLabel = document.createElement("span");
      sLabel.textContent = "Cambiar nivel";
      const sBtns = document.createElement("div");
      sBtns.className = "pm-lvl-btns";
      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", `Bajar nivel de ${u.name}`);
      minus.onclick = () => updateUserRecord(u.id, (rec) => ({ ...rec, level: Math.max(1, rec.level - 1) }));
      const lvlNum = document.createElement("strong");
      lvlNum.textContent = `NVL ${u.level}`;
      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", `Subir nivel de ${u.name}`);
      plus.onclick = () => updateUserRecord(u.id, (rec) => ({ ...rec, level: Math.min(99, rec.level + 1) }));
      sBtns.append(minus, lvlNum, plus);
      stepper.append(sLabel, sBtns);

      actions.append(btnBlock, btnPower, btnPlan, btnWipe, stepper);
      card.append(top, metrics, actions);
      listEl.append(card);
    });
  }

  $("pm-btn-exit")?.addEventListener("click", closeMasterPanel);
  $("pm-btn-lock-exit")?.addEventListener("click", closeMasterPanel);
  $("pm-dock-exit")?.addEventListener("click", closeMasterPanel);
  $("pm-btn-change-pin")?.addEventListener("click", () => openPinGate("change-old"));

  $("pm-dock-pulse")?.addEventListener("click", () => {
    window.jarvisMasterFX?.pulse?.();
    playChime(380, 920, 0.18);
    vibrate(14);
  });

  document.querySelectorAll("[data-pm-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-pm-jump");
      const target = targetId ? $(targetId) : null;
      const scroll = $("pm-scroll");
      document.querySelectorAll("[data-pm-jump]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      if (targetId === "pm-top" && scroll) {
        scroll.scrollTo({ top: 0, behavior: "smooth" });
      } else if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      playChime(440, 620, 0.06);
    });
  });

  $("pm-btn-reset-filter")?.addEventListener("click", () => {
    pmFilter = "all";
    pmSearch = "";
    if ($("pm-search")) $("pm-search").value = "";
    document.querySelectorAll("[data-pm-filter]").forEach((c) => {
      c.classList.toggle("is-active", c.dataset.pmFilter === "all");
    });
    renderMasterPanel();
    $("pm-users-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("pm-btn-add-user")?.addEventListener("click", () => {
    const form = $("pm-add-form");
    if (!form) return;
    form.hidden = !form.hidden;
    if (!form.hidden) {
      $("pm-users-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      $("pm-add-name")?.focus();
    }
  });

  $("pm-add-cancel")?.addEventListener("click", () => {
    const form = $("pm-add-form");
    if (form) form.hidden = true;
  });

  $("pm-add-save")?.addEventListener("click", () => {
    const nameInput = $("pm-add-name");
    const planInput = $("pm-add-plan");
    const lvlInput = $("pm-add-level");
    const name = (nameInput?.value || "").trim();
    if (!name) {
      toast("Escribe el nombre del usuario");
      return;
    }
    const plan = planInput?.value === "pro" ? "pro" : "free";
    const level = Math.max(1, Math.min(99, Number(lvlInput?.value) || 1));
    const list = loadManagedUsers();
    list.unshift({
      id: `u-${Date.now().toString(36)}`,
      name,
      plan,
      energy: 100,
      level,
      memCount: 0,
      memKB: 0,
      blocked: false,
      jarvisOff: false
    });
    saveManagedUsers(list);
    if (nameInput) nameInput.value = "";
    if (lvlInput) lvlInput.value = "1";
    const form = $("pm-add-form");
    if (form) form.hidden = true;
    renderMasterPanel();
    window.jarvisMasterFX?.pulse?.();
    toast(`Usuario "${name}" agregado`);
  });

  $("pm-search")?.addEventListener("input", (e) => {
    pmSearch = e.target.value || "";
    renderMasterPanel();
  });

  document.querySelectorAll("[data-pm-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      pmFilter = chip.dataset.pmFilter || "all";
      document.querySelectorAll("[data-pm-filter]").forEach((c) => {
        c.classList.toggle("is-active", c === chip);
      });
      renderMasterPanel();
    });
  });

  // Inicialización — abre en Inicio y conserva el reactor como pantalla legacy.
  syncUserIdentity();
  renderImprovementHistory();
  applyTheme();
  syncPanelStats();
  renderCalendar();
  renderChat();
  goTo(location.hash && SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "reactor", true);

  if ((read("api_key", "") || "").trim()) {
    loadAutoImprovementRecommendations();
    if ($("home-connection-status")) $("home-connection-status").textContent = "Verificando conexión JARVIX…";
    apiRequest("/api/dashboard")
      .then((dashboard) => {
        if ($("home-connection-status")) $("home-connection-status").textContent = `JARVIX conectado · ${dashboard.contacts_count} contactos · D1`;
      })
      .catch((error) => {
        if ($("home-connection-status")) $("home-connection-status").textContent = `Error JARVIX: ${error.message}`;
      });
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("service-worker.js?v=13").catch(() => {});
  }
})();
