/**
 * Enlaces honestos a la fuente oficial.
 *
 * Las fichas del corpus de demostración apuntan a la portada del portal oficial
 * (p. ej. https://jurisprudencia.pj.gob.pe/), no a la resolución concreta. Antes se
 * mostraba "Abrir fuente oficial" como si fuera la sentencia. Ahora el enlace se
 * etiqueta según lo que realmente abre.
 */

export type SourceLink = {
  href: string;
  /** Texto del botón o enlace. */
  label: string;
  /** true solo si la URL identifica el documento concreto (no una portada o buscador). */
  direct: boolean;
  portal: string;
  /** Aclaración para el usuario sobre qué encontrará en el enlace. */
  note: string;
};

const PORTALS: Array<{ match: RegExp; name: string }> = [
  { match: /jurisprudencia\.pj\.gob\.pe/i, name: "Jurisprudencia PJ" },
  { match: /sedetc\.gob\.pe|tc\.gob\.pe/i, name: "Tribunal Constitucional" },
  { match: /indecopi\.gob\.pe/i, name: "INDECOPI" },
  { match: /mineco\.gob\.pe|mef\.gob\.pe/i, name: "Tribunal Fiscal (MEF)" },
  { match: /spij\.minjus\.gob\.pe/i, name: "SPIJ (MINJUSDH)" },
  { match: /elperuano\.pe/i, name: "El Peruano" },
  { match: /gob\.pe/i, name: "gob.pe" },
];

export function portalName(url: string) {
  return PORTALS.find((item) => item.match.test(url))?.name ?? (safeHost(url) || "portal oficial");
}

function safeHost(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

/** La URL apunta a un documento concreto (ruta con identificador), no a una portada o buscador. */
export function isDirectDocumentUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return false;
    const path = parsed.pathname.replace(/\/+$/, "");
    if (!path || path === "") return false;
    if (/busq|buscador|search|sistematizacion/i.test(path)) return false;
    // Debe incluir un identificador numérico del documento (n.º de norma, expediente, resolución).
    return /\d{3,}/.test(path) || /\d{3,}/.test(parsed.search);
  } catch {
    return false;
  }
}

export function sourceLink(input: { url?: string; demo?: boolean; caseNumber?: string }): SourceLink | null {
  if (!input.url || !/^https?:\/\//i.test(input.url)) return null;
  const portal = portalName(input.url);
  const direct = isDirectDocumentUrl(input.url);
  if (direct) {
    return {
      href: input.url,
      label: `Ver documento en ${portal}`,
      direct: true,
      portal,
      note: input.demo
        ? "El enlace abre la norma oficial; el extracto de la ficha es ilustrativo y debe contrastarse con el texto publicado."
        : "El enlace abre el documento publicado en el portal oficial.",
    };
  }
  return {
    href: input.url,
    label: `Buscar en ${portal}`,
    direct: false,
    portal,
    note: input.demo
      ? `Ficha del corpus de demostración: la referencia${input.caseNumber ? ` ${input.caseNumber}` : ""} es ilustrativa y no enlaza a una resolución publicada. El enlace abre el buscador o la portada de ${portal} para ubicar una resolución equivalente.`
      : `El enlace abre el buscador o la portada de ${portal}, no el documento concreto. Use la referencia de la ficha para ubicarlo.`,
  };
}
