const statusEl = document.getElementById("status");
const caseSelect = document.getElementById("caseSelect");
const caseMeta = document.getElementById("caseMeta");
const messagesEl = document.getElementById("messages");

function setStatus(text) {
  statusEl.textContent = text;
}

async function loadConfig() {
  const stored = await chrome.storage.local.get(["baseUrl", "token", "caseId"]);
  document.getElementById("baseUrl").value = stored.baseUrl || "https://glosa.inoo.pe";
  document.getElementById("token").value = stored.token || "";
  return stored;
}

async function api(path, options = {}) {
  const { baseUrl, token } = await chrome.storage.local.get(["baseUrl", "token"]);
  if (!token) throw new Error("Configure el token de la extensión.");
  const response = await fetch(`${(baseUrl || "https://glosa.inoo.pe").replace(/\/$/, "")}${path}`, {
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
  caseSelect.innerHTML = "";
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

async function activeTabContext() {
  const tab = await new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "lexia-get-tab" }, (response) => resolve(response?.tab ?? null));
  });
  if (!tab?.id) return { url: "", title: "", text: "" };
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => ({
      url: location.href,
      title: document.title,
      text: (document.body?.innerText || "").slice(0, 4000),
    }),
  });
  return result || { url: tab.url || "", title: tab.title || "", text: "" };
}

document.getElementById("saveConfig").addEventListener("click", async () => {
  await chrome.storage.local.set({
    baseUrl: document.getElementById("baseUrl").value.trim() || "https://glosa.inoo.pe",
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
  const prompt = document.getElementById("prompt").value.trim();
  if (!prompt) return;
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
    messagesEl.insertAdjacentHTML(
      "beforeend",
      `<p class="msg"><strong>Usted · ${selected?.textContent || ""}</strong>${prompt}</p>
       <p class="msg"><strong>Alexia</strong>${(data.content || "").replace(/</g, "&lt;")}</p>`,
    );
    document.getElementById("prompt").value = "";
    setStatus("Respuesta recibida.");
  } catch (error) {
    setStatus(error.message);
  }
});

loadConfig()
  .then(() => loadCases())
  .catch((error) => setStatus(error.message));
