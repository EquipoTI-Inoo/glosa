import type { Faq } from "@/lib/seo/jsonld";
import { legalSources, SOURCE_ALIASES } from "@/lib/sources/catalog";

/** Número de entidades del directorio de referencia (catálogo de nombres, no integraciones). */
export const DIRECTORY_COUNT = legalSources.length;
export const DIRECTORY_COUNT_LABEL = DIRECTORY_COUNT.toLocaleString("en-US");

export const MODULES = [
  "Alexia · Conversación",
  "Revisor y redline",
  "Redactor",
  "Equipo IA",
  "Radar de plazos",
  "Jurisprudencia y normas",
  "Asistente documental",
  "Agenda",
  "Notas y reuniones",
  "Cronología",
  "Biblioteca virtual",
  "Clientes y casos",
  "Extensión de Chrome",
] as const;

/** Entidades destacadas del directorio (nombre exacto del catálogo + sigla corriente). */
export const FEATURED_ENTITIES: { short: string; name: string }[] = [
  { short: "Poder Judicial", name: "Poder Judicial" },
  { short: "Tribunal Constitucional", name: "Tribunal Constitucional" },
  { short: "Corte Suprema", name: "Corte Suprema de Justicia de la República" },
  { short: "Congreso de la República", name: "Congreso de la República" },
  { short: "SUNAT", name: "Superintendencia Nacional de Aduanas y de Administración Tributaria" },
  { short: "Tribunal Fiscal", name: "Tribunal Fiscal" },
  { short: "INDECOPI", name: "Instituto Nacional de Defensa de la Competencia y de la Protección de la Propiedad Intelectual" },
  { short: "OSCE", name: "Organismo Supervisor de las Contrataciones del Estado" },
  { short: "OECE", name: "Organismo Especializado para las Contrataciones Públicas Eficientes" },
  { short: "SMV", name: "Superintendencia del Mercado de Valores" },
  { short: "SBS", name: "Superintendencia de Banca, Seguros y Administradoras Privadas de Fondos de Pensiones" },
  { short: "SUNARP", name: "Superintendencia Nacional de los Registros Públicos" },
  { short: "SUNAFIL", name: "Superintendencia Nacional de Fiscalización Laboral" },
  { short: "OEFA", name: "Organismo de Evaluación y Fiscalización Ambiental" },
  { short: "ANPD", name: "Autoridad Nacional de Protección de Datos Personales" },
  { short: "MINJUSDH", name: "Ministerio de Justicia y Derechos Humanos" },
  { short: "Contraloría", name: "Contraloría General de la República" },
  { short: "Defensoría del Pueblo", name: "Defensoría del Pueblo" },
  { short: "JNE", name: "Jurado Nacional de Elecciones" },
  { short: "BCRP", name: "Banco Central de Reserva del Perú" },
].filter((e) => legalSources.some((s) => s.name === e.name));

export { SOURCE_ALIASES };

export const HOME_FAQ: Faq[] = [
  {
    q: "¿Qué es LexIA?",
    a: "LexIA es una plataforma de inteligencia jurídica para estudios corporativos en Perú. Reúne a Alexia, su asistente jurídica, con módulos para revisar contratos, consultar jurisprudencia y normas, redactar escritos y gestionar expedientes y plazos. Cada observación enlaza al pasaje exacto de su fuente y el abogado aprueba cada cambio.",
  },
  {
    q: "¿Alexia sustituye el criterio del abogado?",
    a: "No. Alexia acelera la lectura, el contraste normativo y la detección de inconsistencias, pero cada conclusión muestra su pasaje exacto para que lo compruebes. Toda modificación o escrito requiere revisión y aprobación humana: Alexia propone y el abogado decide qué se incorpora, qué se descarta y qué se presenta al cliente.",
  },
  {
    q: "¿Cómo compruebo de dónde proviene cada cita?",
    a: "Cada afirmación relevante lleva un marcador numerado [1] [2] [3] vinculado al pasaje literal del contrato, expediente o norma consultada. Al pulsarlo, el panel lateral de fuentes muestra el fragmento y su ubicación, para que compares en segundos lo que dice la respuesta con lo que dice el texto original.",
  },
  {
    q: "¿Qué fuentes normativas y de jurisprudencia usa LexIA?",
    a: "LexIA trabaja sobre los documentos de cada expediente y ofrece un directorio de 2,295 entidades peruanas, como el Poder Judicial, el Tribunal Constitucional, SUNAT o INDECOPI, como referencia temática. El corpus de jurisprudencia y normas del MVP es de demostración, por lo que toda cita debe contrastarse en la fuente oficial.",
  },
  {
    q: "¿Cómo se protege la confidencialidad de los casos?",
    a: "El acceso requiere cuenta del estudio y los expedientes se separan por estudio y por perfil. El tratamiento de datos personales se orienta a la Ley N.º 29733 y al secreto profesional, y según la política de privacidad los documentos del estudio se usan para asistir a su equipo y no para entrenar modelos públicos.",
  },
  {
    q: "¿Puedo exportar los documentos a Word?",
    a: "Sí. El Redactor y el Revisor de LexIA exportan los documentos en formato .docx, de modo que puedes continuar el trabajo en Word, compartir la versión con el cliente o enviarla a la contraparte. Antes de exportar, revisa que los cambios aceptados sean coherentes y que las referencias internas sigan siendo correctas.",
  },
  {
    q: "¿Qué hace la extensión de Chrome de LexIA?",
    a: "La extensión de Chrome «LexIA · Alexia» abre a Alexia en el panel lateral del navegador, permite recortar páginas jurídicas y guardarlas en un caso, y captura reuniones de Google Meet y Zoom para convertirlas en notas del expediente. Está disponible para los estudios que usan LexIA; consulta su activación en la demostración.",
  },
  {
    q: "¿Cómo se contrata LexIA para un estudio o gerencia legal?",
    a: "Solicita una demostración desde el formulario de la página de demostración: indica tu nombre, el estudio, tu correo y qué necesitas revisar. Coordinamos contigo el alcance, los accesos por equipo y la incorporación. La demostración se hace con documentos de ejemplo o anonimizados para que evalúes el flujo completo.",
  },
];
