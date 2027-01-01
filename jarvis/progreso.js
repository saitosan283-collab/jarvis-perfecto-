(() => {
  const STORAGE_KEY = "jarvis-progreso-personal-v1";
  const form = document.getElementById("personal-progress-form");
  if (!form) return;

  const status = document.getElementById("personal-progress-status");
  const eventList = document.getElementById("personal-event-list");
  const eventDate = form.elements.namedItem("eventDate");
  const eventTitle = form.elements.namedItem("eventTitle");
  const savedFields = [
    "dayPriority", "dayTask2", "dayTask3", "focusHours", "restHours",
    "timeNote", "waterGlasses", "movementMinutes", "bodyNote",
    "lifeOne", "lifeTwo", "lifeThree",
  ];
  let state = { events: [] };
  let loadFailed = false;

  function localDate() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function readStoredData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { events: [] };
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !Array.isArray(data.events)) throw new Error("Formato no válido");
      return data;
    } catch {
      loadFailed = true;
      status.textContent = "No pude leer los datos guardados; no los modificaré.";
      return { events: [] };
    }
  }

  function renderEvents() {
    eventList.replaceChildren();
    state.events.forEach((event) => {
      const item = document.createElement("li");
      item.textContent = `${event.date} · ${event.title}`;
      eventList.append(item);
    });
  }

  function render() {
    state = readStoredData();
    savedFields.forEach((name) => {
      const field = form.elements.namedItem(name);
      if (field) field.value = state[name] ?? "";
    });
    eventDate.value ||= localDate();
    renderEvents();
  }

  function save() {
    if (loadFailed) return;
    const next = { ...state, events: state.events };
    savedFields.forEach((name) => {
      next[name] = form.elements.namedItem(name)?.value ?? "";
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      state = next;
      status.textContent = "Guardado en este dispositivo.";
    } catch {
      status.textContent = "No se pudo guardar en este dispositivo.";
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    save();
  });

  document.getElementById("personal-event-add").addEventListener("click", () => {
    const title = eventTitle.value.trim();
    if (!title || !eventDate.value || loadFailed) {
      status.textContent = "Escribe un evento y elige una fecha para agregarlo.";
      return;
    }
    state.events.push({ date: eventDate.value, title });
    eventTitle.value = "";
    renderEvents();
    save();
  });

  window.jarvisPersonalProgress = { render };
  render();
})();
