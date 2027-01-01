(() => {
  const home = document.getElementById("jarvis-home");
  if (!home) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const todayKey = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  };
  const storageRead = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  };
  const storageWrite = (key, value) => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  };

  const scheduleRows = $$(".home-schedule-row[data-home-hour]");
  const renderSchedule = (now) => {
    if (!scheduleRows.length) return;
    const currentHour = now.getHours() + now.getMinutes() / 60;
    let currentRow = null;
    let nextRow = null;
    scheduleRows.forEach((row) => {
      const hour = Number(row.dataset.homeHour);
      if (hour <= currentHour) currentRow = row;
      else if (!nextRow) nextRow = row;
      row.classList.remove("is-current", "is-next");
      const marker = $("b", row);
      if (marker) marker.hidden = true;
    });
    currentRow?.classList.add("is-current");
    if (nextRow) {
      nextRow.classList.add("is-next");
      const marker = $("b", nextRow);
      if (marker) marker.hidden = false;
    }

    const currentActivity = currentRow
      ? $("span", currentRow)?.textContent.toLowerCase() || "organizar tu día"
      : "preparar tu mañana";
    const nowLabel = $("#agenda-now");
    const nextLabel = $("#agenda-next");
    if (nowLabel) nowLabel.textContent = currentActivity;
    if (nextLabel) {
      if (nextRow) {
        const hour = Number(nextRow.dataset.homeHour);
        const time = `${hour % 12 || 12}${hour >= 12 ? "PM" : "AM"}`;
        const activity = $("span", nextRow)?.textContent.toLowerCase() || "siguiente actividad";
        nextLabel.textContent = `${time} ${activity}`;
      } else {
        nextLabel.textContent = "6AM inicio y enfoque, mañana";
      }
    }
  };

  const setReactorState = (state) => {
    home.dataset.state = state;
    if (!window.gsap || reducedMotion) return;
    const speed = state === "thinking" ? 3.2 : state === "speaking" ? 1.65 : 1;
    $$(".reactor-orbit", home).forEach((orbit) => {
      window.gsap.getTweensOf(orbit).forEach((tween) => tween.timeScale(speed));
    });
    window.gsap.to(".reactor-core-light", {
      scale: state === "speaking" ? 1.32 : state === "thinking" ? 1.2 : 1,
      opacity: state === "speaking" ? 1 : state === "thinking" ? 0.9 : 0.72,
      duration: 0.5,
      ease: "sine.out",
      overwrite: true
    });
  };
  home.dataset.state = "resting";

  const renderClock = () => {
    const now = new Date();
    const clock = $("#home-clock");
    const agendaTime = $("#agenda-time");
    const greeting = $("#home-greeting");
    const hour = now.getHours();
    if (clock) {
      clock.textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      clock.dateTime = now.toISOString();
    }
    if (agendaTime) agendaTime.textContent = now.toLocaleTimeString("en-US", { hour: "numeric" }).replace(/\s/g, "");
    if (greeting) greeting.textContent = hour >= 12 ? "Buenas tardes, Señor" : "Buenos días, Señor";
    renderSchedule(now);
  };

  const renderDates = () => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const dateFormat = new Intl.DateTimeFormat("es-NI", { weekday: "long", day: "numeric", month: "long" });
    const todayLabel = $("#home-today-date");
    const tomorrowLabel = $("#home-tomorrow-date");
    if (todayLabel) todayLabel.textContent = dateFormat.format(today);
    if (tomorrowLabel) tomorrowLabel.textContent = dateFormat.format(tomorrow);
  };

  const dayStorageKey = (name) => `jarvis-home-${name}-${todayKey()}`;
  const taskInputs = $$("[data-home-task]");
  const rewardCount = $("#home-reward-count");
  const rewardMessage = $("#home-reward-message");
  const syncReward = () => {
    const complete = taskInputs.filter((input) => input.checked).length;
    if (rewardCount) rewardCount.textContent = `${complete} de 3 completadas`;
    if (rewardMessage) {
      rewardMessage.textContent = complete === 3
        ? "Tus tres prioridades están listas. Disfruta un premio que te haga bien."
        : "Termina tus tres prioridades y elige una pausa que disfrutes.";
    }
  };

  try {
    const savedTasks = JSON.parse(storageRead(dayStorageKey("tasks"), "[]"));
    taskInputs.forEach((input, index) => {
      input.checked = savedTasks[index] === true;
      input.addEventListener("change", () => {
        const values = taskInputs.map((task) => task.checked);
        storageWrite(dayStorageKey("tasks"), JSON.stringify(values));
        syncReward();
      });
    });
  } catch {
    taskInputs.forEach((input) => input.addEventListener("change", syncReward));
  }
  syncReward();

  const waterCount = $("#home-water-count");
  const waterGlasses = $("#home-water-glasses");
  const waterButton = $("#home-water-add");
  const exerciseCheck = $("#home-exercise-check");
  let waterValue = Math.min(8, Math.max(0, Number(storageRead(dayStorageKey("water"), "0")) || 0));
  for (let index = 0; index < 8; index += 1) {
    const glass = document.createElement("span");
    glass.className = "home-water-glass";
    glass.setAttribute("aria-hidden", "true");
    waterGlasses?.append(glass);
  }
  const renderWater = () => {
    if (waterCount) waterCount.textContent = String(waterValue);
    if (waterGlasses) {
      waterGlasses.setAttribute("aria-label", `${waterValue} de 8 vasos`);
      $$(".home-water-glass", waterGlasses).forEach((glass, index) => {
        glass.style.setProperty("--water-fill", index < waterValue ? "78%" : "0%");
      });
    }
    if (waterButton) {
      waterButton.disabled = waterValue >= 8;
      waterButton.textContent = waterValue >= 8 ? "Meta diaria completada" : "+ Registrar un vaso";
    }
  };
  renderWater();
  waterButton?.addEventListener("click", () => {
    waterValue = Math.min(8, waterValue + 1);
    storageWrite(dayStorageKey("water"), String(waterValue));
    renderWater();
  });

  if (exerciseCheck) {
    exerciseCheck.checked = storageRead(dayStorageKey("exercise"), "false") === "true";
    exerciseCheck.addEventListener("change", () => {
      storageWrite(dayStorageKey("exercise"), String(exerciseCheck.checked));
    });
  }

  const energyLabels = ["Tómate un momento para recargar.", "Ve a tu ritmo; cada paso cuenta.", "Energía equilibrada para seguir.", "Buen impulso. Cuida también tus pausas.", "¡Aprovecha tu energía con intención!"];
  const energyMessage = $("#home-energy-message");
  const energyButtons = $$("[data-energy]");
  const updateEnergy = (value) => {
    energyButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.energy === String(value))));
    if (energyMessage) energyMessage.textContent = energyLabels[Number(value) - 1] || "Elige un nivel para registrar cómo te sientes.";
  };
  const savedEnergy = storageRead(dayStorageKey("energy"), "");
  if (savedEnergy) updateEnergy(savedEnergy);
  energyButtons.forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      storageWrite(dayStorageKey("energy"), button.dataset.energy);
      updateEnergy(button.dataset.energy);
    });
  });
  if (savedEnergy) updateEnergy(savedEnergy);

  const reminderForm = $("#home-reminder-form");
  const reminderInput = $("#home-reminder-input");
  const reminderList = $("#home-reminder-list");
  const reminderStatus = $("#home-reminder-status");
  const remindersKey = dayStorageKey("reminders");
  let reminders = [];
  try {
    const savedReminders = JSON.parse(storageRead(remindersKey, "[]"));
    if (Array.isArray(savedReminders)) reminders = savedReminders.filter((value) => typeof value === "string");
  } catch {
    reminders = [];
  }
  const renderReminders = () => {
    if (!reminderList) return;
    reminderList.textContent = "";
    reminders.forEach((reminder, index) => {
      const item = document.createElement("li");
      const text = document.createElement("span");
      const remove = document.createElement("button");
      text.textContent = reminder;
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Eliminar recordatorio: ${reminder}`);
      remove.addEventListener("click", () => {
        const nextReminders = reminders.filter((_, itemIndex) => itemIndex !== index);
        if (!storageWrite(remindersKey, JSON.stringify(nextReminders))) {
          if (reminderStatus) reminderStatus.textContent = "No se pudo actualizar este recordatorio.";
          return;
        }
        reminders = nextReminders;
        renderReminders();
      });
      item.append(text, remove);
      reminderList.append(item);
    });
  };
  renderReminders();
  reminderForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = reminderInput?.value.trim();
    if (!value) {
      reminderInput?.reportValidity();
      return;
    }
    reminders.push(value);
    if (!storageWrite(remindersKey, JSON.stringify(reminders))) {
      reminders.pop();
      if (reminderStatus) reminderStatus.textContent = "No se pudo guardar el recordatorio en este dispositivo.";
      return;
    }
    reminderForm.reset();
    if (reminderStatus) reminderStatus.textContent = "Recordatorio guardado para hoy.";
    renderReminders();
  });

  const financeForm = $("#home-finance-form");
  const financeKind = $("#home-finance-kind");
  const financeAmount = $("#home-finance-amount");
  const financeDetail = $("#home-finance-detail");
  const financeStatus = $("#home-finance-status");
  const financeList = $("#home-finance-list");
  const financeExpenses = $("#home-finance-expenses");
  const financeIncome = $("#home-finance-income");
  const financeGoalForm = $("#home-goal-form");
  const financeGoalAmount = $("#home-goal-amount");
  const financeGoalSummary = $("#home-goal-summary");
  const financeGoalProgress = $("#home-goal-progress");
  const financeGoalTrack = $("#home-goal-track");
  const savingsTotal = $("#home-savings-total");
  const financeStorageKey = "jarvis-home-finance-records";
  const goalStorageKey = `jarvis-home-goal-${todayKey().slice(0, 7)}`;
  const currency = new Intl.NumberFormat("es-NI", { style: "currency", currency: "NIO", maximumFractionDigits: 2 });
  const readFinanceRecords = () => {
    try {
      const saved = JSON.parse(storageRead(financeStorageKey, "[]"));
      if (!Array.isArray(saved)) return [];
      return saved.filter((record) => record
        && (record.type === "income" || record.type === "expense")
        && Number.isFinite(record.amount)
        && record.amount > 0
        && typeof record.date === "string"
        && typeof record.detail === "string");
    } catch {
      return [];
    }
  };
  const getFinanceTotals = (records) => records.reduce((totals, record) => {
    totals[record.type] += record.amount;
    return totals;
  }, { expense: 0, income: 0 });
  const renderFinance = () => {
    const records = readFinanceRecords();
    const todayRecords = records.filter((record) => record.date === todayKey());
    const totals = getFinanceTotals(todayRecords);
    if (financeExpenses) financeExpenses.textContent = todayRecords.some((record) => record.type === "expense") ? currency.format(totals.expense) : "Sin registros";
    if (financeIncome) financeIncome.textContent = todayRecords.some((record) => record.type === "income") ? currency.format(totals.income) : "Sin registros";
    if (financeList) {
      financeList.textContent = "";
      todayRecords.slice(-5).reverse().forEach((record) => {
        const item = document.createElement("li");
        const detail = document.createElement("span");
        const amount = document.createElement("strong");
        detail.textContent = `${record.type === "expense" ? "Gasto" : "Ingreso"} · ${record.detail}`;
        amount.textContent = `${record.type === "expense" ? "−" : "+"}${currency.format(record.amount)}`;
        item.append(detail, amount);
        financeList.append(item);
      });
    }

    const monthKey = todayKey().slice(0, 7);
    const monthlyRecords = records.filter((record) => record.date.startsWith(monthKey));
    const monthlyTotals = getFinanceTotals(monthlyRecords);
    const balance = monthlyTotals.income - monthlyTotals.expense;
    const goal = Math.max(0, Number(storageRead(goalStorageKey, "0")) || 0);
    const progress = goal ? Math.min(100, Math.max(0, (balance / goal) * 100)) : 0;
    if (financeGoalAmount && goal > 0) financeGoalAmount.value = String(goal);
    if (financeGoalSummary) {
      financeGoalSummary.textContent = goal
        ? balance >= 0
          ? `Llevas ${currency.format(balance)}; faltan ${currency.format(Math.max(0, goal - balance))} para tu meta.`
          : `Tu balance neto del mes es ${currency.format(balance)}.`
        : "Define una meta mensual para ver tu avance.";
    }
    if (financeGoalProgress) financeGoalProgress.textContent = goal ? `${Math.round(progress)}% de tu meta` : "";
    if (financeGoalTrack) financeGoalTrack.style.transform = `scaleX(${progress / 100})`;
    if (savingsTotal) {
      savingsTotal.textContent = monthlyRecords.length
        ? balance > 0
          ? currency.format(balance)
          : `Balance ${currency.format(balance)}`
        : "Aún sin movimientos";
    }
  };
  renderFinance();
  financeForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Number(financeAmount?.value);
    const detail = financeDetail?.value.trim() || "";
    if (!Number.isFinite(amount) || amount <= 0 || !detail) {
      if (financeStatus) financeStatus.textContent = "Escribe un monto mayor que cero y un detalle.";
      return;
    }
    const records = readFinanceRecords();
    records.push({ type: financeKind?.value === "income" ? "income" : "expense", amount, detail, date: todayKey() });
    if (!storageWrite(financeStorageKey, JSON.stringify(records))) {
      if (financeStatus) financeStatus.textContent = "No se pudo guardar el movimiento en este dispositivo.";
      return;
    }
    financeForm.reset();
    if (financeStatus) financeStatus.textContent = "Movimiento guardado en este dispositivo.";
    renderFinance();
  });
  financeGoalForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Number(financeGoalAmount?.value);
    if (!Number.isFinite(amount) || amount <= 0) {
      if (financeGoalSummary) financeGoalSummary.textContent = "Escribe una meta mayor que cero.";
      return;
    }
    if (!storageWrite(goalStorageKey, String(amount))) {
      if (financeGoalSummary) financeGoalSummary.textContent = "No se pudo guardar la meta en este dispositivo.";
      return;
    }
    renderFinance();
  });

  const dialogs = $$(".home-sheet", home);
  const lenisByDialog = new WeakMap();
  let activeTrigger = null;

  const initLenis = (dialog) => {
    if (!window.Lenis) return;
    const wrapper = $(".home-sheet-scroll", dialog);
    const content = $(".home-sheet-content", dialog);
    if (!wrapper || !content) return;
    const lenis = new window.Lenis({
      wrapper,
      content,
      autoRaf: true,
      smoothWheel: true,
      syncTouch: true,
      allowNestedScroll: true,
      respectReducedMotion: true
    });
    lenisByDialog.set(dialog, lenis);
  };

  const openDialog = (dialog, trigger) => {
    if (!dialog || dialog.open) return;
    activeTrigger = trigger;
    delete dialog.dataset.closing;
    dialog.showModal();
    initLenis(dialog);
    const focusTarget = dialog.id === "panel-assistant"
      ? $("#home-chat-input", dialog)
      : $("[data-home-close]", dialog);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    if (window.gsap && !reducedMotion) {
      window.gsap.fromTo(dialog, { y: "100%", opacity: 0 }, {
        y: "0%",
        opacity: 1,
        duration: 0.58,
        ease: "power3.out",
        clearProps: "transform,opacity"
      });
    }
  };

  const closeDialog = (dialog) => {
    if (!dialog?.open || dialog.dataset.closing === "true") return;
    dialog.dataset.closing = "true";
    const finish = () => {
      if (dialog.id === "panel-assistant") {
        window.speechSynthesis?.cancel();
        recognition?.stop();
      }
      dialog.close();
      delete dialog.dataset.closing;
      const lenis = lenisByDialog.get(dialog);
      lenis?.destroy();
      lenisByDialog.delete(dialog);
      if (activeTrigger?.isConnected) activeTrigger.focus({ preventScroll: true });
      activeTrigger = null;
      setReactorState("resting");
    };
    if (window.gsap && !reducedMotion) {
      window.gsap.to(dialog, { y: "100%", opacity: 0, duration: 0.36, ease: "power2.in", onComplete: finish });
    } else {
      finish();
    }
  };

  $$("[data-home-panel]", home).forEach((button) => {
    button.addEventListener("click", () => {
      const dialog = $(`#panel-${button.dataset.homePanel}`, home);
      openDialog(dialog, button);
    });
  });
  $("#home-chat-open")?.addEventListener("click", (event) => {
    openDialog($("#panel-assistant", home), event.currentTarget);
  });
  $$("[data-home-close]", home).forEach((button) => {
    button.addEventListener("click", () => closeDialog(button.closest("dialog")));
  });
  dialogs.forEach((dialog) => {
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog(dialog);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
    const handle = $(".home-sheet-handle", dialog);
    let startPoint = null;
    handle?.addEventListener("pointerdown", (event) => {
      startPoint = { x: event.clientX, y: event.clientY };
    });
    handle?.addEventListener("pointerup", (event) => {
      if (!startPoint) return;
      const deltaY = event.clientY - startPoint.y;
      const deltaX = Math.abs(event.clientX - startPoint.x);
      startPoint = null;
      if (deltaY > 72 && deltaY > deltaX * 1.3) closeDialog(dialog);
    });
    handle?.addEventListener("pointercancel", () => { startPoint = null; });
  });

  const messages = $("#home-chat-messages");
  const input = $("#home-chat-input");
  const form = $("#home-chat-form");
  const status = $("#home-chat-status");
  const submitButton = $(".home-chat-send", form);
  const addMessage = (text, role) => {
    const message = document.createElement("p");
    message.className = role === "user" ? "home-chat-message is-user" : "home-chat-message";
    message.textContent = text;
    messages?.append(message);
    if (messages) messages.scrollTop = messages.scrollHeight;
  };
  const readChatHistory = (limit = 60) => {
    try {
      const saved = JSON.parse(storageRead("jp_chats", "[]"));
      if (!Array.isArray(saved)) return [];
      return saved.filter((message) => message && (message.r === "user" || message.r === "model") && typeof message.t === "string").slice(-limit);
    } catch {
      return [];
    }
  };
  const chatHistory = readChatHistory(40);
  if (chatHistory.length) {
    messages.textContent = "";
    chatHistory.forEach(({ r, t }) => addMessage(t, r));
  }

  const saveChatMessage = (role, text) => {
    const history = readChatHistory();
    history.push({ r: role, t: text });
    storageWrite("jp_chats", JSON.stringify(history.slice(-60)));
  };

  const speakReply = (text) => {
    if (storageRead("jp_habla", "1") === "0" || !("speechSynthesis" in window)) {
      window.setTimeout(() => setReactorState("resting"), 1600);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 0.96;
    utterance.onend = () => setReactorState("resting");
    utterance.onerror = () => setReactorState("resting");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const sendPrompt = async (prompt) => {
    const query = prompt.trim();
    if (!query || !messages) return;
    if (input) input.value = "";
    addMessage(query, "user");
    saveChatMessage("user", query);
    if (storageRead("jp_usuario_bloqueado", "0") === "1" || storageRead("jp_jarvis_apagado", "0") === "1") {
      const message = storageRead("jp_usuario_bloqueado", "0") === "1"
        ? "El acceso a Jarvis está bloqueado para este usuario."
        : "Jarvis está apagado para este usuario.";
      addMessage(message, "model");
      saveChatMessage("model", message);
      if (status) status.textContent = message;
      return;
    }
    if (/^(jarvis[,:\s]*)?(abre|abrir)\s+(mis\s+)?clientes[.!?]*$/i.test(query)) {
      const reply = "Abriendo tus clientes, Señor.";
      addMessage(reply, "model");
      saveChatMessage("model", reply);
      window.setTimeout(() => {
        const assistantDialog = $("#panel-assistant", home);
        closeDialog(assistantDialog);
        window.jarvisNavigate?.("contactos");
      }, 700);
      return;
    }
    if (/cu[aá]nto\s+(he\s+)?gast(?:é|e|ado)|gastos?\s+de\s+hoy/i.test(query)) {
      const todayRecords = readFinanceRecords().filter((record) => record.date === todayKey());
      const hasExpenses = todayRecords.some((record) => record.type === "expense");
      const expenses = getFinanceTotals(todayRecords).expense;
      const reply = hasExpenses
        ? `Hoy has registrado ${currency.format(expenses)} en gastos.`
        : "Aún no hay gastos de hoy registrados. Cuando los registres, podré mostrarte el total.";
      addMessage(reply, "model");
      saveChatMessage("model", reply);
      return;
    }

    if (status) {
      status.textContent = "Jarvis está pensando…";
      status.classList.remove("is-error");
    }
    if (submitButton) submitButton.disabled = true;
    setReactorState("thinking");
    try {
      const endpoint = home.dataset.workerUrl;
      const response = await fetch(`${endpoint}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query, voice: storageRead("jp_voz", "jarvis") })
      });
      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Jarvis recibió una respuesta que no pudo interpretar.");
      }
      if (!response.ok) {
        throw new Error(data?.error || data?.message || `No se pudo conectar con Jarvis (error ${response.status}).`);
      }
      const reply = typeof data?.reply === "string" ? data.reply.trim() : "";
      if (!reply) throw new Error(data?.error || "Jarvis no devolvió una respuesta.");
      addMessage(reply, "model");
      saveChatMessage("model", reply);
      if (status) status.textContent = "Jarvis está listo.";
      setReactorState("speaking");
      speakReply(reply);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo conectar con Jarvis.";
      addMessage(message, "model");
      saveChatMessage("model", message);
      if (status) {
        status.textContent = message;
        status.classList.add("is-error");
      }
      setReactorState("resting");
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  };

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!input?.value.trim()) return;
    void sendPrompt(input.value);
  });

  let recognition = null;
  const micButton = $("#home-chat-mic");
  micButton?.addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (status) {
        status.textContent = "El dictado por voz no está disponible en este navegador. Escribe tu pregunta.";
        status.classList.add("is-error");
      }
      input?.focus();
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = "es-NI";
    recognition.interimResults = false;
    micButton.classList.add("is-listening");
    setReactorState("listening");
    if (status) {
      status.textContent = "Escuchando…";
      status.classList.remove("is-error");
    }
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript && input) {
        input.value = transcript;
        void sendPrompt(transcript);
      }
    };
    recognition.onerror = () => {
      if (status) {
        status.textContent = "No pude captar tu voz. Inténtalo otra vez o escribe tu pregunta.";
        status.classList.add("is-error");
      }
      setReactorState("resting");
    };
    recognition.onend = () => {
      recognition = null;
      micButton.classList.remove("is-listening");
      if (home.dataset.state === "listening") setReactorState("resting");
    };
    try {
      recognition.start();
    } catch {
      recognition = null;
      micButton.classList.remove("is-listening");
      setReactorState("resting");
      if (status) {
        status.textContent = "No se pudo iniciar el micrófono. Revisa los permisos del navegador.";
        status.classList.add("is-error");
      }
    }
  });

  renderClock();
  renderDates();
  window.setInterval(() => {
    renderClock();
    renderDates();
  }, 15_000);

  let gsapMotionInitialized = false;
  const initGsapMotion = () => {
    if (!window.gsap || reducedMotion || gsapMotionInitialized) return;
    gsapMotionInitialized = true;
    home.classList.remove("home-css-motion");
    const motion = window.gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const outer = window.gsap.to(".reactor-orbit-outer", {
        rotation: 360,
        duration: 72,
        ease: "none",
        repeat: -1,
        transformOrigin: "50% 50%"
      });
      const middle = window.gsap.to(".reactor-orbit-middle", {
        rotation: -360,
        duration: 48,
        ease: "none",
        repeat: -1,
        transformOrigin: "50% 50%"
      });
      const inner = window.gsap.to(".reactor-orbit-inner", {
        rotation: 360,
        duration: 36,
        ease: "none",
        repeat: -1,
        transformOrigin: "50% 50%"
      });
      const breath = window.gsap.to("#home-reactor", {
        scale: 1.025,
        duration: 3.4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
      });
      return () => [outer, middle, inner, breath].forEach((tween) => tween.kill());
    });
    window.gsap.from(".home-greeting > *", { y: 12, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power2.out" });
    window.gsap.from("#home-reactor", { y: 8, opacity: 0, duration: 1.1, ease: "power3.out", delay: 0.08 });
    window.gsap.from(".home-agenda, .home-dock", { y: 14, opacity: 0, duration: 0.7, stagger: 0.12, ease: "power2.out", delay: 0.25 });
    setReactorState(home.dataset.state || "resting");
  };
  if (window.gsap) initGsapMotion();
  else if (!reducedMotion) home.classList.add("home-css-motion");

  const loadMotionLibraries = async () => {
    const gsapReady = reducedMotion || window.gsap
      ? Promise.resolve()
      : import("https://esm.sh/gsap@3.15.1?bundle")
      .then((module) => {
        const engine = module.gsap || module.default?.gsap || module.default;
        if (!engine?.to) throw new Error("GSAP no está disponible.");
        window.gsap = engine;
        initGsapMotion();
      })
      .catch((error) => console.warn("GSAP no está disponible; se usan las animaciones CSS.", error));
    const lenisReady = window.Lenis
      ? Promise.resolve()
      : import("https://esm.sh/lenis@1.3.32?bundle")
      .then((module) => {
        const Lenis = module.default;
        if (typeof Lenis !== "function") throw new Error("Lenis no está disponible.");
        window.Lenis = Lenis;
      })
      .catch((error) => console.warn("Lenis no está disponible; se conserva el desplazamiento nativo.", error));
    await Promise.all([gsapReady, lenisReady]);
  };
  void loadMotionLibraries();

  const shaderMount = async () => {
    const target = $("#home-shader");
    if (!target || reducedMotion || !window.WebGL2RenderingContext) return;
    try {
      const paper = await import("https://esm.sh/@paper-design/shaders@0.0.84");
      const color = paper.getShaderColorFromString;
      const mount = new paper.ShaderMount(target, paper.grainGradientFragmentShader, {
        u_colorBack: color("#050504"),
        u_colors: ["#332312", "#a77837", "#f0d7a2", "#17110a"].map(color),
        u_colorsCount: 4,
        u_softness: 0.68,
        u_intensity: 0.12,
        u_noise: 0.2,
        u_shape: 5,
        u_noiseTexture: paper.getShaderNoiseTexture()
      }, { alpha: true, antialias: false }, 0.16, 0, 1, 900_000);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) mount.setSpeed(0);
        else mount.setSpeed(0.16);
      });
    } catch (error) {
      console.warn("El fondo de Paper Shaders no está disponible; se mantiene el fondo CSS.", error);
    }
  };
  void shaderMount();
})();
