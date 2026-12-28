// Recorte de la página activa. No se inyecta en todas las páginas: el panel
// lateral lo ejecuta bajo demanda con chrome.scripting.executeScript({ files })
// cuando el usuario pulsa «Guardar en caso» (permiso activeTab). El valor de la
// última expresión es el resultado que recibe el panel.
(() => {
  const main = document.querySelector("main, article, #contenido, .contenido") || document.body;
  return {
    url: location.href,
    title: document.title,
    text: (main?.innerText || "").slice(0, 8000),
  };
})();
