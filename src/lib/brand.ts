export const brand = {
  name: "Lexia",
  legalName: "Lexia",
  tagline: "Practicante interno para estudios jurídicos",
  productLine: "Asistente de IA para el trabajo contractual y de investigación",
  locale: "es-PE",
  jurisdiction: "Perú",
  supportEmail: "hola@lexia.pe",
  disclaimer:
    "Lexia propone y el abogado decide. Toda afirmación jurídica relevante debe contrastarse con la fuente citada. Nada sale del estudio sin revisión humana.",
  demoNotice:
    "Corpus de demostración del MVP. Las fichas ilustran el flujo de trabajo y no sustituyen la consulta en el Poder Judicial, el Tribunal Constitucional, Indecopi, el Tribunal Fiscal o el SPIJ.",
} as const;

export type Brand = typeof brand;
