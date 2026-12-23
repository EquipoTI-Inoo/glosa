export type LibraryCategory = "Libro" | "Revista jurídica" | "Compendio legislativo" | "Actualidad";

export type LibraryChapter = {
  id: string;
  heading: string;
  content: string;
};

export type LibraryWork = {
  id: string;
  category: LibraryCategory;
  title: string;
  author: string;
  publisher: string;
  year: number;
  materia: string;
  edition: string;
  isbnOrIssn: string;
  summary: string;
  chapters: LibraryChapter[];
};

export const libraryWorks: LibraryWork[] = [
  {
    id: "lib-obligaciones-2025",
    category: "Libro",
    title: "Tratado Práctico de Obligaciones y Contratos en el Código Civil Peruano",
    author: "M. Castillo & R. Osterling (ed. demostración)",
    publisher: "Fondo Editorial Jurídico Demo",
    year: 2025,
    materia: "Obligaciones",
    edition: "4.ª edición revisada",
    isbnOrIssn: "ISBN 978-612-0000-01-1",
    summary:
      "Análisis práctico de cumplimiento, mora, cláusula penal, resolución extrajudicial y responsabilidad contractual con jurisprudencia casatoria peruana.",
    chapters: [
      {
        id: "cap-1",
        heading: "Capítulo I · Formación del contrato y buena fe",
        content:
          "La buena fe objetiva (art. 1362 del Código Civil) irradia desde la negociación hasta la ejecución contractual. Impone deberes accesorios de información, lealtad y cooperación que impiden conductas contradictorias (venire contra factum proprium). En los contratos de adhesión, la interpretación de cláusulas oscuras se realiza siempre a favor de la parte que no las redactó (art. 1401 CC).",
      },
      {
        id: "cap-2",
        heading: "Capítulo II · Cláusula penal y control judicial (arts. 1341-1346)",
        content:
          "La cláusula penal cumple una doble función: liquidar anticipadamente los daños derivados del incumplimiento y compeler al deudor a cumplir. Sin embargo, el artículo 1346 del Código Civil faculta al juez a reducirla equitativamente cuando resulta manifiestamente excesiva en proporción al interés del acreedor y al grado de ejecución parcial.",
      },
      {
        id: "cap-3",
        heading: "Capítulo III · Resolución por intimación y cláusula resolutoria expresa",
        content:
          "El mecanismo del artículo 1429 CC exige carta notarial con identificación precisa del incumplimiento, concesión de un plazo mínimo de quince días y apercibimiento expreso. En cambio, la cláusula resolutoria expresa (art. 1430 CC) opera de pleno derecho desde que la parte fiel comunica su decisión de valerse de ella, siempre que la prestación haya sido individualizada con precisión.",
      },
    ],
  },
  {
    id: "lib-procesal-laboral-2025",
    category: "Libro",
    title: "Litigación Estratégica bajo la Nueva Ley Procesal del Trabajo",
    author: "L. Toyama & E. Vinatea (ed. demostración)",
    publisher: "Fondo Editorial Jurídico Demo",
    year: 2025,
    materia: "Laboral",
    edition: "3.ª edición",
    isbnOrIssn: "ISBN 978-612-0000-02-8",
    summary:
      "Guía práctica de audiencias de conciliación y juzgamiento, carga dinámica de la prueba, desnaturalización de locación y casación laboral.",
    chapters: [
      {
        id: "cap-1",
        heading: "Capítulo I · Presunción de laboralidad y primacía de la realidad",
        content:
          "El artículo 23.2 de la Ley N.° 29497 establece que, acreditada la prestación personal de servicios, se presume la existencia de un vínculo laboral a plazo indeterminado, salvo prueba en contrario del empleador. En litigios por locación de servicios, los correos de asignación de horario y supervisión directa resultan determinantes.",
      },
      {
        id: "cap-2",
        heading: "Capítulo II · Audiencia de juzgamiento y alegatos orales",
        content:
          "La oralidad prevalece sobre lo escrito. El abogado litigante debe estructurar su teoría del caso en tres ejes: hechos controvertidos, prueba actuada en audiencia y norma jurídica aplicable, evitando lecturas extensas de la demanda.",
      },
    ],
  },
  {
    id: "rev-derecho-corporativo-2026",
    category: "Revista jurídica",
    title: "Revista Peruana de Derecho Corporativo y Compliance · N.° 48",
    author: "Comité Editorial (demo)",
    publisher: "Publicaciones Jurídicas Lima",
    year: 2026,
    materia: "Protección de datos",
    edition: "Vol. 12 · Trimestre IV",
    isbnOrIssn: "ISSN 2415-0048",
    summary:
      "Número monográfico sobre el nuevo Reglamento de la Ley de Protección de Datos Personales (D.S. 016-2024-JUS), gobernanza de IA en estudios jurídicos y responsabilidad de directores.",
    chapters: [
      {
        id: "art-1",
        heading: "Artículo 1 · Notificación de incidentes de seguridad en 48 horas ante la ANPD",
        content:
          "Con la entrada en vigor del D.S. 016-2024-JUS, los titulares de bancos de datos deben implementar protocolos internos de respuesta ante brechas de seguridad que permitan evaluar el riesgo y notificar a la Autoridad Nacional de Protección de Datos Personales en un plazo máximo de 48 horas desde la toma de conocimiento.",
      },
      {
        id: "art-2",
        heading: "Artículo 2 · Oficial de Datos Personales y debida diligencia en proveedores cloud",
        content:
          "Los contratos de encargo de tratamiento con proveedores tecnológicos deben incorporar cláusulas de confidencialidad, ubicación de servidores, flujo transfronterizo y devolución o supresión de datos al término del servicio.",
      },
    ],
  },
  {
    id: "rev-arbitraje-2025",
    category: "Revista jurídica",
    title: "Anuario de Arbitraje Comercial y Contratación Pública · N.° 19",
    author: "Consejo de Arbitraje (demo)",
    publisher: "Publicaciones Jurídicas Lima",
    year: 2025,
    materia: "Arbitraje",
    edition: "Edición Anual 2025",
    isbnOrIssn: "ISSN 2309-0019",
    summary:
      "Estudio de la jurisprudencia reciente sobre anulación de laudos arbitrales, convenios patológicos y medidas cautelares en sede arbitral.",
    chapters: [
      {
        id: "art-1",
        heading: "Artículo 1 · Patologías frecuentes del convenio arbitral y cómo prevenirlas",
        content:
          "Un convenio arbitral debe designar inequívocamente la institución administradora, el número de árbitros, la sede y el idioma. La remisión a instituciones inexistentes o reglas contradictorias abre incidentes de competencia que retrasan el fondo del litigio.",
      },
    ],
  },
  {
    id: "comp-civil-2026",
    category: "Compendio legislativo",
    title: "Compendio Sistematizado: Código Civil y Código Procesal Civil (Concordado 2026)",
    author: "Equipo de Sistematización Normativa (demo)",
    publisher: "Compendios Legales Perú",
    year: 2026,
    materia: "Arrendamiento",
    edition: "Actualización diciembre 2026",
    isbnOrIssn: "REF COMP-CIV-2026",
    summary:
      "Texto concordado con notas de vigencia, modificatorias recientes sobre desalojo notarial (Ley 30933), allanamiento futuro (Ley 30201) y contratación electrónica.",
    chapters: [
      {
        id: "sec-1",
        heading: "Sección Arrendamiento · Arts. 1666 a 1712 del Código Civil",
        content:
          "Art. 1700 CC: Vencido el plazo del contrato, si el arrendatario permanece en el uso del bien arrendado, no se entiende que hay renovación tácita, sino la continuación del arrendamiento, bajo sus mismas estipulaciones, hasta que el arrendador solicite su devolución, la cual puede pedir en cualquier momento.",
      },
      {
        id: "sec-2",
        heading: "Sección Desalojo · Art. 594 CPC y Ley N.° 30201",
        content:
          "Los contratos de arrendamiento de inmuebles que contengan cláusula de allanamiento a futuro del arrendatario, con firmas legalizadas ante notario público o juez de paz, permiten al juez notificar la demanda y ordenar el lanzamiento en plazo breve si no se acredita la vigencia del contrato o el pago de la renta.",
      },
    ],
  },
  {
    id: "comp-tributario-2026",
    category: "Compendio legislativo",
    title: "Compendio Tributario 2026: TUO Código Tributario, Renta e IGV",
    author: "Equipo Tributario (demo)",
    publisher: "Compendios Legales Perú",
    year: 2026,
    materia: "Tributario",
    edition: "Edición 2026",
    isbnOrIssn: "REF COMP-TRIB-2026",
    summary:
      "Normativa consolidada con referencias a criterios de observancia obligatoria del Tribunal Fiscal, prescripción y fehaciencia de gastos.",
    chapters: [
      {
        id: "sec-1",
        heading: "Principio de causalidad y fehaciencia · Art. 37 LIR",
        content:
          "A fin de establecer la renta neta de tercera categoría se deducirá de la renta bruta los gastos necesarios para producirla y mantener su fuente, en tanto la deducción no esté expresamente prohibida por ley y se acredite la realidad económica de la operación.",
      },
    ],
  },
  {
    id: "act-elperuano-01",
    category: "Actualidad",
    title: "Alerta Normativa · Entrada en plena vigencia de obligaciones del D.S. 016-2024-JUS",
    author: "Boletín de Actualidad Jurídica (demo)",
    publisher: "Resumen Diario El Peruano (demo)",
    year: 2026,
    materia: "Protección de datos",
    edition: "Publicado: 18 dic 2026",
    isbnOrIssn: "BOLETÍN 2026-12-18",
    summary:
      "Resumen ejecutivo de obligaciones exigibles a estudios jurídicos y empresas privadas: registro de incidentes, portabilidad y oficial de datos.",
    chapters: [
      {
        id: "nota-1",
        heading: "Impacto práctico para estudios y empresas",
        content:
          "Se recomienda auditar las cláusulas de privacidad en contratos con clientes y proveedores, verificar la inscripción de bancos de datos ante la ANPD y designar un responsable interno para responder solicitudes ARCO dentro de los plazos legales.",
      },
    ],
  },
  {
    id: "act-elperuano-02",
    category: "Actualidad",
    title: "Actualidad Judicial · Nuevos criterios de la Corte Suprema sobre penalidades en contratos B2B",
    author: "Boletín de Actualidad Jurídica (demo)",
    publisher: "Resumen Jurisprudencial (demo)",
    year: 2026,
    materia: "Obligaciones",
    edition: "Publicado: 14 dic 2026",
    isbnOrIssn: "BOLETÍN 2026-12-14",
    summary:
      "Síntesis de sentencias casatorias recientes que precisan parámetros objetivos para la reducción equitativa de penalidades diarias.",
    chapters: [
      {
        id: "nota-1",
        heading: "Criterios clave para la redacción contractual",
        content:
          "Al redactar cláusulas penales conviene fijar un tope acumulado proporcional (por ejemplo, entre 10% y 15% del valor contractual) y vincular el cálculo a daños previsibles, reduciendo el riesgo de reducción judicial bajo el artículo 1346 CC.",
      },
    ],
  },
];

export type ChapterMatch = {
  chapterId: string;
  heading: string;
  snippet: string;
  occurrences: number;
};

export function searchInsideWork(work: LibraryWork, query: string): ChapterMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches: ChapterMatch[] = [];

  for (const ch of work.chapters) {
    const haystack = `${ch.heading} ${ch.content}`.toLowerCase();
    const idx = haystack.indexOf(q);
    if (idx === -1) continue;

    let count = 0;
    let pos = 0;
    while ((pos = haystack.indexOf(q, pos)) !== -1) {
      count++;
      pos += q.length;
    }

    const contentIdx = ch.content.toLowerCase().indexOf(q);
    const start = Math.max(0, contentIdx - 50);
    const end = Math.min(ch.content.length, (contentIdx === -1 ? 0 : contentIdx) + q.length + 90);
    const snippet =
      (start > 0 ? "…" : "") +
      ch.content.slice(start, end).trim() +
      (end < ch.content.length ? "…" : "");

    matches.push({ chapterId: ch.id, heading: ch.heading, snippet, occurrences: count });
  }

  return matches;
}

export function formatBibliographicCite(
  work: LibraryWork,
  style: "apa" | "iso690" | "juridico",
): string {
  if (style === "apa") {
    return `${work.author} (${work.year}). ${work.title} (${work.edition}). ${work.publisher}. ${work.isbnOrIssn}.`;
  }
  if (style === "iso690") {
    return `${work.author.toUpperCase()}. ${work.title}. ${work.edition}. ${work.publisher}, ${work.year}. ${work.isbnOrIssn}.`;
  }
  return `${work.author}, "${work.title}", ${work.edition}, ${work.publisher}, Lima, ${work.year} (${work.isbnOrIssn}).`;
}
