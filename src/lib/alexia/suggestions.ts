export function alexiaSuggestions(pathname: string) {
  if (pathname.startsWith("/clientes")) {
    return ["Resume los casos de este cliente", "¿Qué plazos tiene este cliente?", "Prepara un reporte interno del cliente"];
  }
  if (pathname.startsWith("/casos")) {
    return ["Resume el caso activo", "¿Qué falta en este expediente?", "Lista los plazos del caso"];
  }
  if (pathname.startsWith("/revisor")) {
    return ["Explica los hallazgos abiertos", "Prioriza las correcciones de alto riesgo", "Redacta una nota para el cliente"];
  }
  if (pathname.startsWith("/agenda")) {
    return ["¿Qué vence esta semana?", "Arma el orden del día", "¿Hay audiencias próximas?"];
  }
  if (pathname.startsWith("/asistente-documental")) {
    return ["Resume el documento cargado", "Extrae las obligaciones principales", "Compara con el caso activo"];
  }
  if (pathname.startsWith("/equipo-ia")) {
    return ["¿Qué propuestas están pendientes?", "Resume la última ronda diaria", "¿Qué agente debo ejecutar ahora?"];
  }
  return ["Revisar contrato", "Buscar jurisprudencia", "Resumir expediente"];
}

export function shouldHideAskBar(pathname: string) {
  return (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/chat") ||
    pathname.startsWith("/redactor")
  );
}
