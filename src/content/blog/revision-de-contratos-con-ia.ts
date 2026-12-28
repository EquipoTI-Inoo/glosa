import type { BlogPost } from "@/lib/blog/types";

export const post: BlogPost = {
  slug: "revision-de-contratos-con-ia",
  title: "Revisión de contratos con IA: qué puede detectar y qué debe revisar el abogado",
  seoTitle: "Revisión de contratos con IA: guía práctica | LexIA",
  shortTitle: "Revisión de contratos con IA: guía práctica",
  description:
    "Qué detecta la revisión de contratos con IA (plazos, monedas, cláusulas omitidas), cómo funciona un redline y qué decisiones siguen siendo del abogado.",
  excerpt:
    "Qué inconsistencias encuentra una IA en un contrato, cómo leer un redline y dónde termina la ayuda de la herramienta y empieza el criterio del abogado.",
  category: "Contratos",
  tags: ["Contratos", "Redline", "Revisión"],
  keyword: "revisión de contratos con IA",
  cover: "/fotos/profesional-oficina.jpg",
  coverAlt: "Profesional trabajando en una oficina con luz natural, fotografía ilustrativa",
  publishedAt: "2026-12-28",
  updatedAt: "2026-12-28",
  intro:
    "Revisar un contrato es, en buena parte, un ejercicio de lectura atenta: comprobar que las fechas encajan, que los montos coinciden, que cada obligación tiene su contraparte y que no falta ninguna cláusula esencial. Es exactamente el tipo de trabajo donde la inteligencia artificial puede ahorrar horas, siempre que el abogado mantenga el control de lo que se cambia.",
  quickAnswer:
    "La revisión de contratos con IA es el análisis automático de un contrato para detectar inconsistencias, riesgos y cláusulas omitidas, ordenadas por severidad y enlazadas a la cláusula exacta. La herramienta propone una redacción alternativa en formato redline, pero el abogado evalúa cada hallazgo, decide qué cambios acepta y aprueba la versión final.",
  body: `
## ¿Qué es la revisión de contratos con IA?

La revisión de contratos con IA consiste en que un sistema lea el contrato completo, lo compare con criterios de revisión y señale hallazgos concretos: incongruencias, riesgos y omisiones. Cada hallazgo indica su severidad y la cláusula donde aparece, y puede venir con una redacción alternativa que el abogado acepta, modifica o descarta.

La diferencia con una lectura manual no es la calidad del criterio, sino la **cobertura**: la herramienta revisa cada cláusula con la misma atención, incluso en la página treinta, y no se cansa al comparar montos o fechas repetidos a lo largo del documento.

## Inconsistencias frecuentes que una IA puede detectar

Para ilustrarlo, tomemos el contrato de arrendamiento de demostración que usa LexIA (los datos son **ilustrativos**, no corresponden a un caso real):

- **Plazos invertidos.** La cláusula tercera indica que el plazo vence el 1 de marzo de 2026 y se inicia el 15 de marzo de 2026. La fecha de término es anterior a la de inicio.
- **Monedas distintas.** La cláusula cuarta fija una renta de S/ 8,500 mensuales; la quinta consigna US$ 2,300 sin indicar tipo de cambio.
- **Datos personales sin aviso.** El contrato prevé el tratamiento de datos del arrendatario sin informar la finalidad, como exige la Ley N.º 29733.

Estos son los tipos de hallazgo más habituales:

| Categoría | Ejemplo | Severidad típica |
|---|---|---|
| Plazos y fechas | Término anterior al inicio, plazos de preaviso incompatibles | Alta |
| Montos y monedas | Montos distintos para la misma obligación, moneda sin tipo de cambio | Alta |
| Obligaciones | Obligación sin plazo, sin responsable o sin consecuencia por incumplimiento | Media |
| Cláusulas omitidas | Falta solución de controversias, penalidad o confidencialidad | Media |
| Referencias internas | Remisión a una cláusula o anexo que no existe | Baja a media |
| Datos personales | Tratamiento sin información de finalidad | Media |

La severidad no es una verdad absoluta: es una propuesta de priorización. Un plazo invertido en un contrato que se firmará mañana es crítico; una referencia interna rota en un borrador inicial puede esperar.

## Qué es un redline y cómo ayuda a comparar cambios

Un redline es la presentación de un texto con los cambios marcados: lo eliminado aparece tachado y lo añadido, subrayado o resaltado. Es el formato que los abogados ya usan con el control de cambios de Word, y permite ver de un vistazo qué se modifica sin releer todo el contrato.

En una revisión con IA, el redline cumple una función adicional: separa con claridad **el texto original** de **la alternativa sugerida**. Así, el abogado no recibe un contrato "reescrito" en el que es difícil saber qué cambió, sino propuestas puntuales, cada una vinculada a su hallazgo.

Una buena práctica es revisar el redline por hallazgo, no por página: abrir el hallazgo, leer la cláusula original, leer la propuesta, decidir y pasar al siguiente.

## ¿Qué debe revisar siempre el abogado?

El abogado debe revisar siempre el contexto comercial del contrato, la estrategia de negociación, la asignación de riesgos entre las partes y la redacción final de cada cláusula modificada. La IA detecta incongruencias en el texto, pero no conoce la relación entre las partes ni qué concesiones son aceptables para el cliente.

En concreto, quedan del lado del abogado:

1. **El riesgo real para el cliente.** Una penalidad alta puede ser un problema o una ventaja, según quién la pague.
2. **Lo que no está en el documento.** Acuerdos verbales, correos previos o condiciones de mercado.
3. **La negociación.** Qué cambios proponer, en qué orden y con qué argumentos.
4. **La coherencia del conjunto.** Al aceptar varias propuestas, comprobar que el contrato siga siendo consistente.
5. **La aprobación final.** Nadie más debe dar por cerrada una versión.

## Flujo de revisión en LexIA

El [revisor de contratos de LexIA](/funcionalidades/revisor-de-contratos) sigue un flujo pensado para que el abogado conserve el control:

1. **Carga del contrato** en formato Word o PDF, dentro del expediente del cliente.
2. **Análisis** con hallazgos ordenados por severidad (alta, media, baja).
3. **Cada hallazgo enlazado a su cláusula**, con el pasaje exacto a la vista.
4. **Texto original frente a alternativa sugerida**, en formato redline.
5. **Aprobación del abogado** hallazgo por hallazgo: aceptar, editar o descartar.
6. **Exportación a Word (.docx)** de la versión revisada, para seguir negociando con la contraparte.

Si necesitas comparar dos versiones del mismo contrato (por ejemplo, la que enviaste y la que devolvió la contraparte), el [asistente documental](/funcionalidades/asistente-documental) compara versiones cláusula a cláusula. Y si quieres preguntar algo puntual sobre el contrato, puedes hacerlo con [Alexia](/alexia), que responde con citas al pasaje.

## Cómo preparar un contrato para revisarlo con IA

- **Sube la versión completa**, con anexos y adendas. Un anexo faltante produce hallazgos falsos ("no se define el inmueble").
- **Indica el rol del cliente.** No es lo mismo revisar como arrendador que como arrendatario.
- **Define el objetivo**: revisión general, foco en penalidades, foco en datos personales.
- **Usa documentos anonimizados** en las primeras pruebas.

Cuando el contrato revisado deba convertirse en un escrito o en una carta a la contraparte, la guía sobre [redacción de escritos legales con IA](/blog/redaccion-de-escritos-legales-con-ia) explica cómo mantener el mismo nivel de control en la etapa de redacción.
`,
  faq: [
    {
      q: "¿La IA puede aprobar cambios en un contrato por sí sola?",
      a: "No debería. Una herramienta de revisión responsable propone cambios en formato redline y espera la decisión del abogado. En LexIA, cada hallazgo se acepta, edita o descarta de forma individual, y ninguna modificación se incorpora al documento sin aprobación humana. La versión final siempre la cierra el abogado responsable del caso.",
    },
    {
      q: "¿Qué tipos de contratos se pueden revisar con IA?",
      a: "Se pueden revisar contratos civiles y comerciales habituales, como arrendamientos, prestación de servicios, compraventas, acuerdos de confidencialidad o contratos de distribución. La calidad del análisis depende de que el documento esté completo, con anexos y adendas, y de que el abogado indique el rol del cliente y el objetivo de la revisión.",
    },
    {
      q: "¿Puedo exportar el contrato revisado a Word?",
      a: "Sí. En LexIA, la versión revisada se exporta en formato .docx para continuar el trabajo en Word, compartirla con el cliente o enviarla a la contraparte. Antes de exportar, conviene revisar que los cambios aceptados sean coherentes entre sí y que las referencias internas entre cláusulas sigan siendo correctas.",
    },
  ],
  related: ["redaccion-de-escritos-legales-con-ia", "inteligencia-artificial-para-abogados-peru", "ley-29733-ia-estudios-juridicos"],
};
