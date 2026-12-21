export const brand = {
  name: "Glosa",
  legalName: "Glosa",
  tagline: "Anotación, cita y criterio para el estudio",
  productLine: "Plataforma de IA para estudios jurídicos en Perú y LatAm",
  locale: "es-PE",
  jurisdiction: "Perú",
  supportEmail: "hola@glosa.legal",
  disclaimer:
    "Glosa propone y el abogado decide. Toda afirmación jurídica relevante debe contrastarse con la fuente citada. Nada sale del estudio sin revisión humana.",
  confidentiality:
    "La información del estudio está sujeta a secreto profesional y a la Ley 29733 de Protección de Datos Personales. Glosa no usa los documentos del cliente para entrenar modelos.",
  demoNotice:
    "Corpus de demostración del MVP. Las fichas ilustran el flujo de trabajo y no sustituyen la consulta en el Poder Judicial, el Tribunal Constitucional, Indecopi, el Tribunal Fiscal o el SPIJ.",
  loginQuote:
    "El resumen que encabeza toda resolución y el escrito en Perú. Glosa anota al margen, cita la fuente y deja la decisión en manos del abogado.",
} as const;

export type Brand = typeof brand;
