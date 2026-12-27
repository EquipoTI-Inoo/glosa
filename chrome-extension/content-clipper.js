// Expone el texto principal de la página para el panel lateral.
(() => {
  if (window.__lexiaClipper) return;
  window.__lexiaClipper = true;
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "lexia-clip") return false;
    const main = document.querySelector("main, article, #contenido, .contenido") || document.body;
    sendResponse({
      url: location.href,
      title: document.title,
      text: (main?.innerText || "").slice(0, 8000),
    });
    return true;
  });
})();
