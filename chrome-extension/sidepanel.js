const DEFAULT_BASE_URL = "https://glosa.inoo.pe";
const statusEl = document.getElementById("status");
const caseSelect = document.getElementById("caseSelect");
const caseMeta = document.getElementById("caseMeta");
const messagesEl = document.getElementById("messages");

function setStatus(text) {
  statusEl.textContent = text;
}

function normalizeBaseUrl(value) {
  return (value || DEFAULT_BASE_URL).replace(/\/$/, "");
}

async function loadConfig() {
  const stored = await chrome.storage.local.get(["baseUrl", "token", "caseId"]);
  document.getElementById("baseUrl").value = stored.baseUrl || DEFAULT_BASE_URL;
  document.getElementById("token").value = stored.token || "";
  return stored;
}

async function api(path, options = {}) {
  const { baseUrl, token } = await chrome.storage.local.get(["baseUrl", "token"]);
  if (!token) throw new Error("Configure el token de la extensión.");
  const response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Error ${response.status}`);
  return data;
}

function caseLabel(matter) {
  const tag = matter.tag || matter.title;
  return `${tag} · ${matter.client || "Sin cliente"} · ${matter.representedParty || ""}`.trim();
}

async function loadCases() {
  const data = await api("/api/cases");
  const stored = await chrome.storage.local.get(["caseId"]);
  caseSelect.replaceChildren();
  for (const matter of data.cases || []) {
    const option = document.createElement("option");
    option.value = matter.id;
    option.textContent = caseLabel(matter);
    option.dataset.meta = `${matter.representedParty || ""} · ${matter.code || ""}`;
    caseSelect.appendChild(option);
  }
  if (stored.caseId) caseSelect.value = stored.caseId;
  const selected = (data.cases || []).find((item) => item.id === caseSelect.value) || data.cases?.[0];
  if (selected) {
    caseSelect.value = selected.id;
    caseMeta.textContent = `${selected.representedParty || ""} · ${selected.code || ""}`;
    await chrome.storage.local.set({ caseId: selected.id });
  }
}

async function activeTab() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "lexia-get-tab" }, (response) => resolve(response?.tab ?? null));
  });
}

/**
 * Lee la pestaña activa inyectando content-clipper.js bajo demanda (permiso
 * activeTab o los hosts jurídicos declarados). No hay script inyectado en
 * todas las páginas.
 */
async function activeTabContext() {
  const tab = await activeTab();
  if (!tab?.id) return { url: "", title: "", text: "" };
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content-clipper.js"],
    });
    return injection?.result || { url: tab.url || "", title: tab.title || "", text: "" };
  } catch {
    throw new Error("No se puede leer esta pestaña. Pulse el ícono de LexIA en la página y vuelva a intentarlo.");
  }
}

/** Agrega un mensaje al historial usando nodos de texto (sin HTML). */
function appendMessage(author, text) {
  const paragraph = document.createElement("p");
  paragraph.className = "msg";
  const strong = document.createElement("strong");
  strong.textContent = author;
  paragraph.appendChild(strong);
  paragraph.appendChild(document.createTextNode(text));
  messagesEl.appendChild(paragraph);
  paragraph.scrollIntoView({ block: "end" });
}

document.getElementById("saveConfig").addEventListener("click", async () => {
  const baseUrl = document.getElementById("baseUrl").value.trim() || DEFAULT_BASE_URL;
  if (!/^https:\/\//i.test(baseUrl) && !/^http:\/\/localhost(:\d+)?$/i.test(baseUrl.replace(/\/$/, ""))) {
    setStatus("Use una URL https:// (o http://localhost en desarrollo) para no enviar el token sin cifrar.");
    return;
  }
  await chrome.storage.local.set({
    baseUrl,
    token: document.getElementById("token").value.trim(),
  });
  setStatus("Configuración guardada.");
  try {
    await loadCases();
  } catch (error) {
    setStatus(error.message);
  }
});

caseSelect.addEventListener("change", async () => {
  await chrome.storage.local.set({ caseId: caseSelect.value });
  const option = caseSelect.selectedOptions[0];
  caseMeta.textContent = option?.dataset.meta || "";
});

document.getElementById("clipBtn").addEventListener("click", async () => {
  try {
    const ctx = await activeTabContext();
    await api("/api/extension/clip", {
      method: "POST",
      body: JSON.stringify({
        caseId: caseSelect.value,
        url: ctx.url,
        title: ctx.title,
        excerpt: ctx.text,
      }),
    });
    setStatus("Página guardada en el caso.");
  } catch (error) {
    setStatus(error.message);
  }
});

document.getElementById("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const promptEl = document.getElementById("prompt");
  const prompt = promptEl.value.trim();
  if (!prompt) return;
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  setStatus("Alexia está respondiendo…");
  try {
    let message = prompt;
    if (document.getElementById("useTab").checked) {
      const ctx = await activeTabContext();
      message += `\n\nPestaña: ${ctx.title}\n${ctx.url}\n${ctx.text}`;
    }
    const selected = caseSelect.selectedOptions[0];
    const data = await api("/api/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        matterId: caseSelect.value,
        screen: "chrome-extension",
        mode: "execute",
        approved: true,
      }),
    });
    appendMessage(`Usted · ${selected?.textContent || ""}`, prompt);
    appendMessage("Alexia", data.content || "");
    promptEl.value = "";
    setStatus("Respuesta recibida.");
  } catch (error) {
    setStatus(error.message);
  } finally {
    if (submit) submit.disabled = false;
  }
});

loadConfig()
  .then(() => loadCases())
  .catch((error) => setStatus(error.message));
