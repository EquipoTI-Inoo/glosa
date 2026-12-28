// Service worker de la extensión LexIA.
// Todas las llamadas a la API de LexIA que nacen en content scripts (Meet, Zoom,
// páginas jurídicas) pasan por aquí: así salen con el origen de la extensión y
// no con el de meet.google.com / zoom.us, evitando el bloqueo de CORS.

const DEFAULT_BASE_URL = "https://glosa.inoo.pe";

// Rutas que un content script puede pedir, por método. Nada más.
const ALLOWED_CONTENT_REQUESTS = [
  { method: "GET", path: /^\/api\/cases$/ },
  { method: "POST", path: /^\/api\/meetings$/ },
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
});

function normalizeBaseUrl(value) {
  return (value || DEFAULT_BASE_URL).replace(/\/$/, "");
}

async function lexiaFetch(path, { method = "GET", body } = {}) {
  const { baseUrl, token } = await chrome.storage.local.get(["baseUrl", "token"]);
  if (!token) return { ok: false, status: 0, data: { error: "Configure el token en el panel de Alexia." } };
  try {
    const response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: { error: `No se pudo conectar con LexIA (${error?.message || "error de red"}).` },
    };
  }
}

function isAllowedContentRequest(message) {
  const method = String(message.method || "GET").toUpperCase();
  const path = String(message.path || "");
  return ALLOWED_CONTENT_REQUESTS.some((rule) => rule.method === method && rule.path.test(path));
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Solo se atienden mensajes de esta misma extensión.
  if (sender.id !== chrome.runtime.id) return false;

  if (message?.type === "lexia-get-tab") {
    chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      sendResponse({ tab: tabs[0] ?? null });
    });
    return true;
  }

  if (message?.type === "lexia-api") {
    // Desde content scripts solo se permiten rutas concretas.
    if (sender.tab && !isAllowedContentRequest(message)) {
      sendResponse({ ok: false, status: 403, data: { error: "Operación no permitida desde esta página." } });
      return false;
    }
    lexiaFetch(String(message.path || ""), {
      method: String(message.method || "GET").toUpperCase(),
      body: message.body,
    }).then(sendResponse);
    return true;
  }

  return false;
});
