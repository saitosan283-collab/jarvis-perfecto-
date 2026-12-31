(() => {
  const AREAS = ["Ventas","Finanzas","Marketing","Soporte","Operaciones","Clientes","Agenda","Tecnología","Diseño","Legal","Compras"];
  const TAREAS = ["Revisando pendientes","Preparando reporte","Ordenando contactos","Redactando respuesta","Actualizando agenda","Analizando datos"];
  function demoData() {
    let w = 0;
    const agent = (id, nombre, area, rango) => ({ id, nombre, area, rango, tarea: TAREAS[w++ % 6], estado: "active", operativo: true, valor_generado_hoy: {} });
    const cap = { ...agent("d-cap", "Capitán JARVIS", "Dirección", "capitan"), leaders: [] };
    for (let i = 0; i < 22; i++) cap.leaders.push({ ...agent("d-l" + i, "Líder " + (i + 1), AREAS[i % 11], "lider"), workers: [] });
    for (let i = 0; i < 77; i++) { const l = cap.leaders[i % 22]; l.workers.push(agent("d-t" + i, "Agente " + (i + 1), l.area, "trabajador")); }
    const extras = Array.from({ length: 10 }, (_, i) => agent("d-x" + i, "Auxiliar " + (i + 1), "Panel", "extra_panel"));
    const areas = AREAS.map((a) => {
      const ls = cap.leaders.filter((l) => l.area === a), t = ls.reduce((n, l) => n + l.workers.length, 0);
      return { id: a, area: a, lideres: ls.length, trabajadores: t, agentes_activos: ls.length + t, reporte: "Ejemplo" };
    });
    return { jerarquia: [cap], extras_panel: extras, areas };
  }
  const demo = demoData();
  const view = document.getElementById("pm-company-view");
  if (!view) { window.JarvisAgentes = { demo, setData() {} }; return; }

  const style = document.createElement("style");
  style.textContent = "#pm-company-viewport,.pm-company-view-controls{display:none!important}.jg-bar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.jg-bar button{padding:8px 10px;border:1px solid #00d4ff;border-radius:8px;background:#031018;color:#cfefff}#jg-canvas{width:100%;height:65vh;min-height:360px;background:#020a10;border:1px solid #00d4ff55;border-radius:12px;touch-action:none;display:block}#jg-card{padding:12px;margin-top:8px;border:1px solid #00d4ff;border-radius:10px;white-space:pre-line;color:#cfefff}";
  document.head.append(style);
  const box = document.createElement("div");
  box.innerHTML = '<div class="jg-bar" id="jg-nav"></div><div class="jg-bar"><button type="button" data-z="1.25">Acercar</button><button type="button" data-z="0.8">Alejar</button><button type="button" data-z="all">Ver todo</button><span id="jg-source"></span></div><canvas id="jg-canvas" aria-label="Mapa de agentes"></canvas><div id="jg-card">Toque un agente para ver su tarea.</div>';
  document.getElementById("pm-company-viewport").before(box);
  [["pm-dashboard","Dashboard"],["pm-company-view","Vista 3D"],["pm-agent-hierarchy","Organigrama"],["pm-agent-colleagues","Colaboradores"],["pm-company-areas","Áreas"],["pm-captain-reports","Reportes"]].forEach(([id, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.onclick = () => document.querySelector(`[data-pm-side="${id}"]`)?.click();
    box.querySelector("#jg-nav").append(b);
  });

  const canvas = box.querySelector("#jg-canvas"), ctx = canvas.getContext("2d"), card = box.querySelector("#jg-card");
  const SIZE = 260, iso = (x, y) => [x - y, (x + y) / 2];
  let agents = [], zones = [], real = false, selected = null, zoom = 1, cam = [0, 0], visible = false, frame = 0, last = 0;

  function build(data) {
    const old = new Map(agents.map((g) => [g.a.id, g]));
    const list = [];
    (data.jerarquia || []).forEach((c) => { list.push(c); (c.leaders || []).forEach((l) => list.push(l, ...(l.workers || []))); });
    list.push(...(data.extras_panel || []));
    const names = [...new Set(list.map((a) => a.area || "Panel"))], cols = Math.ceil(Math.sqrt(names.length));
    zones = names.map((name, i) => ({ name, x: (i % cols) * SIZE, y: Math.floor(i / cols) * SIZE }));
    agents = list.map((a) => {
      const z = zones[names.indexOf(a.area || "Panel")], rnd = () => 25 + Math.random() * (SIZE - 60);
      const x = z.x + rnd(), y = z.y + rnd();
      const p = old.get(a.id);
      return p && p.z.name === z.name ? { ...p, a, z } : { a, z, x, y, tx: x, ty: y, wait: Math.random() * 3 };
    });
    selected = null;
    card.textContent = "Toque un agente para ver su tarea.";
    box.querySelector("#jg-source").textContent = `${agents.length} agentes · ${real ? "datos de D1" : "DATOS DE EJEMPLO"}`;
    center(agents[0]);
  }
  const center = (g) => { if (g) cam = iso(g.x, g.y); };
  const cargo = (a) => ({ capitan: "Capitán", lider: "Líder", trabajador: "Trabajador" }[a.rango] || "Auxiliar");
  const doing = (a) => a.tarea_actual || (a.estado === "paused" ? "En pausa" : a.tarea) || "Sin tarea registrada";
  const screen = (x, y) => { const [u, v] = iso(x, y); return [canvas.clientWidth / 2 + (u - cam[0]) * zoom, canvas.clientHeight / 2 + (v - cam[1]) * zoom]; };
  function show() {
    const a = selected.a;
    card.textContent = `${a.nombre}\n${cargo(a)} · ${a.area || "Panel"}\nAhora: ${doing(a)}${real ? "" : "\n(ejemplo)"}`;
  }

  function draw(time) {
    if (!visible) { frame = 0; return; }
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (time - last) / 1000); last = time;
    const ratio = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * ratio)) canvas.width = Math.round(W * ratio);
    if (canvas.height !== Math.round(H * ratio)) canvas.height = Math.round(H * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, W, H); ctx.textAlign = "center";
    zones.forEach((z) => {
      const p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => screen(z.x + i * (SIZE - 12), z.y + j * (SIZE - 12)));
      ctx.beginPath(); p.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](...q)); ctx.closePath();
      ctx.fillStyle = "#06202c"; ctx.fill(); ctx.strokeStyle = "#00d4ff66"; ctx.stroke();
      ctx.fillStyle = "#00d4ff"; ctx.font = "bold 13px system-ui"; ctx.fillText(z.name.toUpperCase(), p[0][0], p[0][1] + 16);
    });
    agents.sort((m, n) => m.x + m.y - n.x - n.y).forEach((g) => {
      let moving = false;
      if (g.a.estado !== "paused" && g !== selected) {
        const dx = g.tx - g.x, dy = g.ty - g.y, d = Math.hypot(dx, dy);
        if (d > 2) { moving = true; g.x += (dx / d) * 28 * dt; g.y += (dy / d) * 28 * dt; }
        else if ((g.wait -= dt) < 0) { g.tx = g.z.x + 25 + Math.random() * (SIZE - 60); g.ty = g.z.y + 25 + Math.random() * (SIZE - 60); g.wait = 1 + Math.random() * 3; }
      }
      const [sx, sy] = screen(g.x, g.y);
      if (sx < -80 || sy < -80 || sx > W + 80 || sy > H + 80) return;
      const color = { capitan: "#ffd166", lider: "#00d4ff", trabajador: "#7df9a6" }[g.a.rango] || "#b9a7ff";
      const s = Math.max(0.5, zoom), step = moving ? Math.sin(time / 110 + g.wait * 9) * 3 * s : 0;
      ctx.fillStyle = "#0008"; ctx.beginPath(); ctx.ellipse(sx, sy, 8 * s, 4 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 3 * s; ctx.beginPath();
      ctx.moveTo(sx - 3 * s, sy - 9 * s); ctx.lineTo(sx - 3 * s + step, sy); ctx.moveTo(sx + 3 * s, sy - 9 * s); ctx.lineTo(sx + 3 * s - step, sy); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = color; ctx.fillRect(sx - 5 * s, sy - 20 * s, 10 * s, 12 * s);
      ctx.beginPath(); ctx.arc(sx, sy - 25 * s, 5 * s, 0, 7); ctx.fill();
      if (zoom >= 0.9 || g === selected) {
        ctx.font = "11px system-ui"; ctx.fillStyle = "#fff"; ctx.fillText(g.a.nombre.slice(0, 24), sx, sy - 34 * s - 22);
        ctx.fillStyle = color; ctx.fillText(cargo(g.a), sx, sy - 34 * s - 11);
        ctx.fillStyle = "#9fc4d4"; ctx.fillText(doing(g.a).slice(0, 26), sx, sy - 34 * s);
      }
    });
  }

  const setZoom = (z) => { zoom = Math.max(0.15, Math.min(2.5, z)); };
  box.querySelectorAll("[data-z]").forEach((b) => b.onclick = () => {
    if (b.dataset.z !== "all") return setZoom(zoom * Number(b.dataset.z));
    const xs = zones.map((z) => z.x), ys = zones.map((z) => z.y), w = Math.max(...xs) + SIZE, h = Math.max(...ys) + SIZE;
    cam = iso(w / 2, h / 2); setZoom(canvas.clientWidth / (w + h));
  });
  const pointers = new Map(); let moved = 0;
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); if (!pointers.size) moved = 0; pointers.set(e.pointerId, [e.clientX, e.clientY]); };
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId); if (!prev) return;
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) { setZoom(zoom * Math.hypot(e.clientX - other[0], e.clientY - other[1]) / (Math.hypot(prev[0] - other[0], prev[1] - other[1]) || 1)); moved = 99; }
    else { cam[0] -= (e.clientX - prev[0]) / zoom; cam[1] -= (e.clientY - prev[1]) / zoom; moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]); }
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (moved > 8) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = Math.max(0.5, zoom);
    let best = null, min = 28;
    agents.forEach((g) => { const [sx, sy] = screen(g.x, g.y), d = Math.hypot(sx - x, sy - 14 * s - y); if (d < min) { min = d; best = g; } });
    selected = best;
    if (best) show(); else card.textContent = "Toque un agente para ver su tarea.";
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(draw); } }).observe(canvas);
  build(demo);
  window.JarvisAgentes = {
    demo,
    setData(data) {
      if (!data?.jerarquia?.length) return;
      const id = selected?.a.id, first = !real;
      real = true;
      const view0 = cam; build(data);
      if (!first) cam = view0;
      selected = agents.find((g) => g.a.id === id) || null;
      if (selected) show();
    },
  };

  async function sync() {
    let key = "";
    try { key = (localStorage.getItem("jp_api_key") || "").trim(); } catch {}
    if (!key || document.hidden || (real && !visible)) return;
    try {
      const res = await fetch("https://jarvix-worker.jtsolucionesni.workers.dev/api/agents/jerarquia", {
        headers: { "X-Jarvix-Access": key },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.JarvisAgentes.setData(await res.json());
    } catch (error) {
      box.querySelector("#jg-source").textContent = `${agents.length} agentes · sin conexión (${error.message}) · ${real ? "últimos datos" : "DATOS DE EJEMPLO"}`;
    }
  }
  sync();
  setInterval(sync, 30000);
})();
