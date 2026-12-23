import names from "@/data/juztina-fuentes.json";

export const SOURCE_CATEGORIES = [
  "Poder Legislativo",
  "Poder Judicial",
  "Tribunal Constitucional",
  "Tribunal administrativo",
  "Organismo regulador/supervisor",
  "Ministerio",
  "Gobierno regional",
  "Municipalidad provincial",
  "Municipalidad distrital",
  "Municipalidad metropolitana",
  "Universidad",
  "Otro",
] as const;

export type SourceCategory = (typeof SOURCE_CATEGORIES)[number];

export type LegalSource = {
  id: string;
  name: string;
  category: SourceCategory;
  letter: string;
  officialUrl?: string;
};

export function foldSource(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export function sourceLetter(name: string) {
  const folded = foldSource(name).replace(/[^a-z0-9]/g, "");
  const letter = folded[0]?.toUpperCase() ?? "#";
  return letter >= "A" && letter <= "Z" ? letter : "#";
}

export function classifySource(name: string): SourceCategory {
  const folded = foldSource(name);

  if (folded === "tribunal constitucional") return "Tribunal Constitucional";

  if (
    folded === "congreso de la republica" ||
    folded.startsWith("congreso ") ||
    folded === "asamblea constituyente"
  ) {
    return "Poder Legislativo";
  }

  if (
    folded === "poder judicial" ||
    folded.startsWith("corte suprema") ||
    folded.startsWith("corte superior")
  ) {
    return "Poder Judicial";
  }

  if (folded.startsWith("tribunal ")) return "Tribunal administrativo";

  if (
    folded.startsWith("superintendencia ") ||
    folded.startsWith("organismo supervisor") ||
    folded.startsWith("organismo especializado para las contrataciones") ||
    folded === "organismo de evaluacion y fiscalizacion ambiental" ||
    folded.startsWith("instituto nacional de defensa de la competencia") ||
    folded === "autoridad nacional del servicio civil" ||
    folded === "autoridad nacional de proteccion de datos personales"
  ) {
    return "Organismo regulador/supervisor";
  }

  if (folded.startsWith("ministerio ")) return "Ministerio";
  if (folded.startsWith("gobierno regional")) return "Gobierno regional";

  if (folded.includes("municipalidad") && folded.includes("metropolitana")) {
    return "Municipalidad metropolitana";
  }
  if (folded.startsWith("municipalidad") && folded.includes("provincial")) {
    return "Municipalidad provincial";
  }
  if (folded.startsWith("municipalidad") && folded.includes("distrital")) {
    return "Municipalidad distrital";
  }
  if (
    folded.startsWith("municipalidad de ") &&
    !/\b(cp|cpm|cmp|centro poblado)\b/.test(folded)
  ) {
    return "Municipalidad distrital";
  }

  if (folded.startsWith("universidad ") || folded.startsWith("pontificia universidad")) {
    return "Universidad";
  }

  return "Otro";
}

/** Dominios oficiales incluidos solo cuando el sitio institucional es inequívoco. */
const OFFICIAL_URLS: Record<string, string> = {
  "Congreso de la República": "https://www.congreso.gob.pe/",
  "Tribunal Constitucional": "https://www.tc.gob.pe/",
  "Poder Judicial": "https://www.pj.gob.pe/",
  "Corte Suprema de Justicia de la República": "https://www.pj.gob.pe/",
  "Superintendencia Nacional de Aduanas y de Administración Tributaria": "https://www.sunat.gob.pe/",
  "Tribunal Fiscal": "https://www.mef.gob.pe/es/tribunal-fiscal",
  "Superintendencia Nacional de Fiscalización Laboral": "https://www.sunafil.gob.pe/",
  "Instituto Nacional de Defensa de la Competencia y de la Protección de la Propiedad Intelectual":
    "https://www.indecopi.gob.pe/",
  "Superintendencia del Mercado de Valores": "https://www.smv.gob.pe/",
  "Superintendencia de Banca, Seguros y Administradoras Privadas de Fondos de Pensiones":
    "https://www.sbs.gob.pe/",
  "Organismo de Evaluación y Fiscalización Ambiental": "https://www.oefa.gob.pe/",
  "Superintendencia Nacional de los Registros Públicos": "https://www.sunarp.gob.pe/",
  "Banco Central de Reserva del Perú": "https://www.bcrp.gob.pe/",
};

function sourceId(name: string) {
  return `src-${foldSource(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export const legalSources: LegalSource[] = (names as string[]).map((name) => ({
  id: sourceId(name),
  name,
  category: classifySource(name),
  letter: sourceLetter(name),
  officialUrl: OFFICIAL_URLS[name],
}));

export const sourceByName = new Map(legalSources.map((source) => [source.name, source]));

export const MOST_SEARCHED: { label: string; name: string }[] = [
  { label: "Congreso de la República", name: "Congreso de la República" },
  { label: "Tribunal Constitucional del Perú", name: "Tribunal Constitucional" },
  { label: "Poder Judicial del Perú", name: "Poder Judicial" },
  { label: "Corte Suprema", name: "Corte Suprema de Justicia de la República" },
  { label: "SUNARP", name: "Superintendencia Nacional de los Registros Públicos" },
  { label: "SERVIR", name: "Autoridad Nacional del Servicio Civil" },
  { label: "SUNAT", name: "Superintendencia Nacional de Aduanas y de Administración Tributaria" },
  { label: "Tribunal Fiscal", name: "Tribunal Fiscal" },
  { label: "SUNAFIL", name: "Superintendencia Nacional de Fiscalización Laboral" },
  {
    label: "Indecopi",
    name: "Instituto Nacional de Defensa de la Competencia y de la Protección de la Propiedad Intelectual",
  },
  {
    label: "Autoridad Nacional de Protección de Datos Personales",
    name: "Autoridad Nacional de Protección de Datos Personales",
  },
  { label: "SMV", name: "Superintendencia del Mercado de Valores" },
  {
    label: "SBS",
    name: "Superintendencia de Banca, Seguros y Administradoras Privadas de Fondos de Pensiones",
  },
  { label: "Tribunal de Fiscalización Ambiental", name: "Tribunal de Fiscalización Ambiental" },
  {
    label: "OECE",
    name: "Organismo Especializado para las Contrataciones Públicas Eficientes",
  },
];

/** Siglas de uso corriente. No cambian el nombre del catálogo. */
export const SOURCE_ALIASES: Record<string, string[]> = {
  "Superintendencia Nacional de Aduanas y de Administración Tributaria": ["SUNAT"],
  "Instituto Nacional de Defensa de la Competencia y de la Protección de la Propiedad Intelectual": ["Indecopi"],
  "Autoridad Nacional del Servicio Civil": ["SERVIR"],
  "Superintendencia Nacional de Fiscalización Laboral": ["SUNAFIL"],
  "Superintendencia Nacional de los Registros Públicos": ["SUNARP"],
  "Superintendencia del Mercado de Valores": ["SMV"],
  "Superintendencia de Banca, Seguros y Administradoras Privadas de Fondos de Pensiones": ["SBS"],
  "Organismo de Evaluación y Fiscalización Ambiental": ["OEFA"],
  "Organismo Especializado para las Contrataciones Públicas Eficientes": ["OECE"],
  "Tribunal Constitucional": ["TC"],
  "Poder Judicial": ["PJ"],
  "Corte Suprema de Justicia de la República": ["Corte Suprema"],
};

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function searchSources(query: string, category: SourceCategory | "Todas", letter: string | "Todas") {
  const tokens = foldSource(query).split(/\s+/).filter(Boolean);
  return legalSources.filter((source) => {
    if (category !== "Todas" && source.category !== category) return false;
    if (letter !== "Todas" && source.letter !== letter) return false;
    if (!tokens.length) return true;
    const haystack = foldSource(`${source.name} ${source.category} ${(SOURCE_ALIASES[source.name] ?? []).join(" ")}`);
    return tokens.every((token) => haystack.includes(token));
  });
}
