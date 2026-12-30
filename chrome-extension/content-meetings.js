(() => {
  if (window.__lexiaMeetings) return;
  window.__lexiaMeetings = true;

  const isZoom = location.hostname.includes("zoom.us");
  const source = isZoom ? "chrome_zoom" : "chrome_meet";

  function isActiveMeetingRoom() {
    if (isZoom) return /^\/(wc|j|s)\//i.test(location.pathname);
    return /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}/i.test(location.pathname);
  }

  // Un bloque por nodo de subtítulo: si Meet/Zoom actualiza el texto parcial del
  // mismo nodo, se reemplaza en lugar de duplicarse.
  const blocks = [];
  let blockByNode = new WeakMap();
  let capturing = false;
  let paused = false;
  let startedAt = 0;
  let activeSegmentStart = 0;
  let accumulatedMs = 0;
  let observer = null;
  let mounted = false;

  /** Pide al service worker que llame a la API de LexIA (evita CORS desde Meet/Zoom). */
  function lexiaApi(path, options = {}) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(
          { type: "lexia-api", path, method: options.method || "GET", body: options.body },
          (response) => {
            if (chrome.runtime.lastError) {
              resolve({ ok: false, status: 0, data: { error: "La extensión se actualizó. Recargue la página." } });
              return;
            }
            resolve(response || { ok: false, status: 0, data: { error: "Sin respuesta de la extensión." } });
          },
        );
      } catch {
        resolve({ ok: false, status: 0, data: { error: "La extensión no está disponible. Recargue la página." } });
      }
    });
  }

  function captionNodes() {
    return [
      ...document.querySelectorAll(
        '[aria-live="polite"] span, [role="region"][aria-label*="subtítul" i] span, [role="region"][aria-label*="caption" i] span, .iOzk7, .caption, .captions-text, .live-transcription-subtitle__item',
      ),
    ].filter((node) => !node.closest("#lexia-meet-widget") && !node.closest("[data-message-text]"));
  }

  function captureOnce() {
    if (!capturing || paused) return;
    for (const node of captionNodes()) {
      const text = (node.textContent || "").trim();
      if (!text) continue;
      const speaker =
        node.closest("[data-sender-name]")?.getAttribute("data-sender-name") ||
        node.parentElement?.querySelector(".zs7s8d, .name, .username")?.textContent?.trim() ||
        "Participante";
      const existing = blockByNode.get(node);
      if (existing) {
        existing.text = text;
        existing.speaker = speaker;
        continue;
      }
      const block = { speaker, text, at: new Date().toISOString() };
      blockByNode.set(node, block);
      blocks.push(block);
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(() => captureOnce());
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }

  function stopObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
  }

  function el(tag, styles, text) {
    const node = document.createElement(tag);
    if (styles) node.style.cssText = styles;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function resetCaptureState() {
    blocks.length = 0;
    blockByNode = new WeakMap();
    accumulatedMs = 0;
    activeSegmentStart = capturing && !paused ? Date.now() : 0;
  }

  function currentDurationSeconds() {
    const runningMs = capturing && !paused && activeSegmentStart ? Date.now() - activeSegmentStart : 0;
    return Math.max(0, Math.round((accumulatedMs + runningMs) / 1000));
  }

  function mountWidget() {
    if (mounted || !isActiveMeetingRoom()) return;
    mounted = true;

    const widget = el(
      "div",
      "position:fixed;right:16px;bottom:16px;z-index:2147483646;background:#0A1428;color:#fff;border-radius:14px;padding:10px;font:12px/1.4 sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);width:230px",
    );
    widget.id = "lexia-meet-widget";
    widget.appendChild(el("div", "font-weight:700;margin-bottom:4px", "Alexia · captura"));
    const caseLine = el("div", "margin-bottom:6px;opacity:.85;word-break:break-word", "Caso destino: cargando…");
    widget.appendChild(caseLine);
    const actions = el("div", "display:flex;gap:6px;flex-wrap:wrap");
    const startBtn = el("button", "flex:1;border:0;border-radius:8px;padding:6px;background:#1B2F5B;color:#fff;cursor:pointer", "Iniciar captura");
    const pauseBtn = el("button", "flex:1;border:0;border-radius:8px;padding:6px;cursor:pointer", "Pausar");
    const sendBtn = el("button", "width:100%;border:0;border-radius:8px;padding:6px;background:#fff;color:#0A1428;cursor:pointer", "Enviar a LexIA");
    for (const button of [startBtn, pauseBtn, sendBtn]) {
      button.type = "button";
      actions.appendChild(button);
    }
    widget.appendChild(actions);
    const status = el("div", "margin-top:6px;opacity:.8", "Listo");
    widget.appendChild(status);
    document.documentElement.appendChild(widget);

    function setStatus(text) {
      status.textContent = text;
    }

    let destinationCaseId = null;

    async function refreshDestination() {
      const { caseId } = await chrome.storage.local.get(["caseId"]);
      destinationCaseId = caseId || null;
      if (!destinationCaseId) {
        caseLine.textContent = "Caso destino: ninguno (elíjalo en el panel de Alexia).";
        return;
      }
      const response = await lexiaApi("/api/cases");
      if (!response.ok) {
        caseLine.textContent = `Caso destino: no disponible (${response.data?.error || "sin conexión"}).`;
        return;
      }
      const matter = (response.data.cases || []).find((item) => item.id === destinationCaseId);
      caseLine.textContent = matter
        ? `Caso destino: ${matter.tag || matter.title} · ${matter.client || "Sin cliente"}`
        : "Caso destino: el caso elegido ya no existe. Elija otro en el panel.";
      if (!matter) destinationCaseId = null;
    }

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && (changes.caseId || changes.token || changes.baseUrl)) void refreshDestination();
    });
    void refreshDestination();

    startBtn.addEventListener("click", () => {
      resetCaptureState();
      capturing = true;
      paused = false;
      startedAt = Date.now();
      activeSegmentStart = startedAt;
      pauseBtn.textContent = "Pausar";
      startObserver();
      captureOnce();
      setStatus("Capturando subtítulos…");
    });

    pauseBtn.addEventListener("click", () => {
      if (!capturing) return;
      if (!paused) {
        captureOnce();
        if (activeSegmentStart) accumulatedMs += Date.now() - activeSegmentStart;
        activeSegmentStart = 0;
        paused = true;
        stopObserver();
      } else {
        paused = false;
        activeSegmentStart = Date.now();
        startObserver();
      }
      pauseBtn.textContent = paused ? "Reanudar" : "Pausar";
      setStatus(paused ? "En pausa" : "Capturando subtítulos…");
    });

    sendBtn.addEventListener("click", async () => {
      captureOnce();
      const transcript = blocks.map((item) => `[${item.at}] ${item.speaker}: ${item.text}`).join("\n");
      if (!transcript) {
        setStatus("No hay subtítulos capturados.");
        return;
      }
      const durationSeconds = currentDurationSeconds();
      sendBtn.disabled = true;
      setStatus("Enviando a LexIA…");
      const response = await lexiaApi("/api/meetings", {
        method: "POST",
        body: {
          title: document.title || "Reunión capturada",
          source,
          meetingUrl: location.href,
          startedAt: new Date(startedAt || Date.now()).toISOString(),
          durationSeconds,
          transcript,
          caseId: destinationCaseId,
          status: "draft",
          analyze: true,
        },
      });
      sendBtn.disabled = false;
      if (response.ok) {
        capturing = false;
        paused = false;
        stopObserver();
        resetCaptureState();
        setStatus("Enviado a LexIA.");
      } else {
        setStatus(response.data?.error || "Error al enviar.");
      }
    });
  }

  mountWidget();
  // En Meet (SPA), el usuario puede entrar desde la portada a una sala sin recargar la página.
  if (!mounted && !isZoom) {
    const routeCheck = setInterval(() => {
      if (isActiveMeetingRoom()) {
        clearInterval(routeCheck);
        mountWidget();
      }
    }, 1500);
  }
})();
