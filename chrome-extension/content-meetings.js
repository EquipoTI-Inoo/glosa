(() => {
  if (window.__lexiaMeetings) return;
  window.__lexiaMeetings = true;

  const source = location.hostname.includes("zoom.us") ? "chrome_zoom" : "chrome_meet";
  const blocks = [];
  let capturing = false;
  let paused = false;
  let startedAt = Date.now();

  function captionNodes() {
    return [
      ...document.querySelectorAll("[data-message-text], .iOzk7, .caption, .captions-text, .live-transcription-subtitle__item"),
    ];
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
      const key = `${speaker}|${text}`;
      if (blocks.some((item) => item.key === key)) continue;
      blocks.push({
        key,
        speaker,
        text,
        at: new Date().toISOString(),
      });
    }
  }

  const observer = new MutationObserver(() => captureOnce());
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  const widget = document.createElement("div");
  widget.id = "lexia-meet-widget";
  widget.style.cssText =
    "position:fixed;right:16px;bottom:16px;z-index:2147483646;background:#120E1B;color:#fff;border-radius:14px;padding:10px;font:12px/1.4 sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);width:210px";
  widget.innerHTML = `
    <div style="font-weight:700;margin-bottom:6px">Alexia · captura</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button data-act="start" style="flex:1;border:0;border-radius:8px;padding:6px;background:#6D3BE6;color:#fff">Iniciar captura</button>
      <button data-act="pause" style="flex:1;border:0;border-radius:8px;padding:6px">Pausar</button>
      <button data-act="send" style="width:100%;border:0;border-radius:8px;padding:6px;background:#fff;color:#120E1B">Enviar a LexIA</button>
    </div>
    <div data-status style="margin-top:6px;opacity:.8">Listo</div>
  `;
  document.documentElement.appendChild(widget);

  function setStatus(text) {
    widget.querySelector("[data-status]").textContent = text;
  }

  widget.addEventListener("click", async (event) => {
    const act = event.target?.dataset?.act;
    if (!act) return;
    if (act === "start") {
      capturing = true;
      paused = false;
      startedAt = Date.now();
      setStatus("Capturando subtítulos…");
    }
    if (act === "pause") {
      paused = !paused;
      setStatus(paused ? "En pausa" : "Capturando subtítulos…");
    }
    if (act === "send") {
      captureOnce();
      const transcript = blocks.map((item) => `[${item.at}] ${item.speaker}: ${item.text}`).join("\n");
      if (!transcript) {
        setStatus("No hay subtítulos capturados.");
        return;
      }
      const stored = await chrome.storage.local.get(["baseUrl", "token", "caseId"]);
      if (!stored.token) {
        setStatus("Configure el token en el panel de Alexia.");
        return;
      }
      try {
        const response = await fetch(`${(stored.baseUrl || "https://glosa.inoo.pe").replace(/\/$/, "")}/api/meetings`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stored.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: document.title || "Reunión capturada",
            source,
            meetingUrl: location.href,
            startedAt: new Date(startedAt).toISOString(),
            durationSeconds: Math.round((Date.now() - startedAt) / 1000),
            transcript,
            caseId: stored.caseId || null,
            status: "draft",
            analyze: true,
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "No se pudo enviar");
        setStatus("Enviado a LexIA.");
      } catch (error) {
        setStatus(error.message || "Error al enviar");
      }
    }
  });
})();
