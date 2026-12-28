import type { BlogPost } from "@/lib/blog/types";

export const post: BlogPost = {
  slug: "como-verificar-citas-ia-juridica",
  title: "Cómo verificar las citas de una IA jurídica antes de llevarlas a un escrito",
  seoTitle: "Cómo verificar las citas de una IA jurídica | LexIA",
  shortTitle: "Cómo verificar las citas de una IA jurídica",
  description:
    "Cómo comprobar las citas de una IA jurídica: identifica la fuente, lee el pasaje literal, contrasta en el portal oficial y revisa su vigencia.",
  excerpt:
    "Un procedimiento de cinco pasos y una lista de verificación para que ninguna cita generada por IA llegue a un escrito sin haber sido comprobada en su fuente.",
  category: "Fuentes y citas",
  tags: ["Citas", "Verificación", "Buenas prácticas"],
  keyword: "verificar citas de IA jurídica",
  cover: "/fotos/profesional-pensativo.jpg",
  coverAlt: "Profesional revisando información con atención, fotografía ilustrativa",
  publishedAt: "2026-12-28",
  updatedAt: "2026-12-28",
  intro:
    "Una cita incorrecta en un escrito no es un detalle de forma: puede debilitar un argumento, generar una observación del juzgado o afectar la confianza del cliente. Con la IA generativa, el riesgo cambia de naturaleza, porque las citas erróneas suelen venir bien redactadas y con apariencia de precisión. Esta guía propone un método simple y repetible para comprobar cada cita antes de firmar.",
  quickAnswer:
    "Para verificar una cita de IA jurídica, identifica la fuente exacta (norma, sentencia o documento), abre el pasaje literal, compáralo con lo que afirma la respuesta, confirma el texto en el portal oficial y revisa su vigencia. Si un paso falla o la fuente no aparece, descarta la cita y no la lleves al escrito.",
  body: `
## ¿Por qué hay que verificar las citas de una IA?

Hay que verificar las citas de una IA porque los modelos de lenguaje pueden generar referencias verosímiles que no existen o que dicen algo distinto. Una cita jurídica sustenta un argumento ante un tercero; si es falsa o está desactualizada, el error es del abogado que firma, no de la herramienta que la propuso.

Las causas más frecuentes de una cita incorrecta son tres:

- **Invención:** el modelo completa un patrón ("Casación N.º…", "STC Exp. N.º…") con datos que parecen reales.
- **Atribución equivocada:** el criterio existe, pero corresponde a otro órgano, otra fecha u otra materia.
- **Desactualización:** la norma citada fue modificada o derogada, o el criterio fue superado por uno posterior.

Ninguna de las tres se detecta leyendo solo la respuesta. Hay que ir a la fuente.

## Paso a paso para comprobar una cita

Este procedimiento funciona con cualquier herramienta y toma pocos minutos por cita.

1. **Identifica la fuente exacta.** Anota qué se cita: número de ley y artículo, número de expediente y órgano, o la cláusula y página del documento del caso. Si la respuesta no permite identificarla con precisión, ya es una señal de alerta.
2. **Abre el pasaje literal.** No te quedes con el resumen. Lee el texto completo del artículo, del fundamento o de la cláusula, incluyendo el párrafo anterior y el siguiente.
3. **Compara afirmación y texto.** Pregúntate si el pasaje dice exactamente lo que la respuesta afirma o si la IA amplió, matizó o invirtió el sentido.
4. **Contrasta en el portal oficial.** Para normas, consulta el Sistema Peruano de Información Jurídica ([SPIJ](https://spij.minjus.gob.pe)) o el portal del [Congreso de la República](https://www.congreso.gob.pe). Para jurisprudencia, los portales del [Poder Judicial](https://www.pj.gob.pe) y del [Tribunal Constitucional](https://www.tc.gob.pe).
5. **Revisa la vigencia.** Confirma que la norma no haya sido modificada o derogada y que el criterio jurisprudencial siga siendo aplicable.

| Tipo de cita | Qué comprobar | Dónde |
|---|---|---|
| Norma con rango de ley | Número, artículo, texto vigente y modificaciones | SPIJ, Congreso, diario oficial |
| Sentencia del TC | Número de expediente, fecha, fundamento citado | Portal del Tribunal Constitucional |
| Casación o resolución judicial | Sala, número, fecha, materia | Portal del Poder Judicial |
| Documento del caso | Cláusula, página, versión del documento | Expediente del estudio |

## Señales de alerta en una respuesta generada

Algunas características de una respuesta deberían hacerte desconfiar antes de empezar a verificar:

- La cita no tiene número de artículo, de expediente o de página.
- El número de expediente tiene un formato inusual o mezcla convenciones de distintos órganos.
- La respuesta cita textualmente un pasaje entre comillas pero no te deja abrirlo.
- El criterio atribuido es demasiado conveniente para tu posición y no aparece en ninguna otra fuente.
- La respuesta mezcla términos de otros ordenamientos (por ejemplo, instituciones que no existen en el derecho peruano).
- Al pedir la fuente, la herramienta cambia la cita en lugar de mostrar el pasaje.

Cuando aparece una de estas señales, la cita debe tratarse como **no verificada** hasta demostrar lo contrario.

## ¿Qué debe mostrar una herramienta para que una cita sea verificable?

Una cita es verificable cuando la herramienta muestra la fuente identificada con precisión, el fragmento literal que la sustenta y un enlace o referencia para abrir el documento completo. Si solo ofrece un nombre de norma o un número de expediente sin el pasaje, la verificación queda a tu cargo desde cero.

En términos prácticos, busca estas cuatro características:

1. **Marcadores numerados** junto a cada afirmación, no una lista genérica de fuentes al final.
2. **Fragmento literal** visible al pulsar el marcador.
3. **Ubicación precisa**: página, cláusula, artículo o fundamento.
4. **Separación entre lo que dice la fuente y lo que concluye la IA.**

## Cómo muestra LexIA cada cita enlazada a su pasaje

En LexIA, cada afirmación relevante de [Alexia](/alexia) lleva un marcador [1], [2] o [3]. Al pulsarlo se abre el panel de fuentes con el fragmento literal del contrato, del expediente o de la ficha normativa, junto con su ubicación. Así puedes comparar en segundos lo que dice la respuesta con lo que dice el texto.

Esto no elimina el paso 4 del procedimiento: el corpus de jurisprudencia y normas del MVP de LexIA es de demostración, por lo que siempre hay que contrastar con la fuente oficial. Puedes ver cómo se organiza en [jurisprudencia y normas](/funcionalidades/jurisprudencia-y-normas) y en la página de [fuentes jurídicas](/fuentes-juridicas).

## Checklist de verificación antes de firmar

Usa esta lista antes de enviar cualquier escrito que contenga citas propuestas por una IA:

- Cada cita tiene fuente identificada con número, artículo, fundamento o página.
- Leí el pasaje literal completo, no solo el resumen.
- El pasaje dice lo mismo que la afirmación del escrito.
- Contrasté el texto en el portal oficial.
- Confirmé que la norma está vigente y el criterio sigue siendo aplicable.
- Eliminé o reemplacé toda cita que no pude verificar.
- Otra persona del equipo revisó las citas críticas.

Una práctica útil es dejar constancia, en una nota interna del expediente, de qué citas se verificaron y en qué portal. Si más adelante alguien pregunta por qué se citó un criterio, la respuesta está documentada.

## Errores frecuentes al verificar

- **Verificar solo la existencia.** Que la sentencia exista no significa que diga lo que se afirma.
- **Confiar en la segunda respuesta.** Si la IA corrige la cita cuando le preguntas, verifica la nueva igual que la primera.
- **Saltarse la vigencia.** Un artículo correcto pero modificado puede ser tan problemático como uno inventado.
- **Verificar al final.** Es más eficiente comprobar cada cita mientras se construye el argumento que revisar veinte al cierre.

Si estás empezando a incorporar IA en tu estudio, nuestra guía sobre [inteligencia artificial para abogados en Perú](/blog/inteligencia-artificial-para-abogados-peru) explica cómo encaja la verificación en el flujo general de trabajo.
`,
  faq: [
    {
      q: "¿Cuánto tiempo toma verificar una cita generada por IA?",
      a: "Con la fuente identificada y el pasaje a la vista, verificar una cita toma pocos minutos: leer el fragmento, compararlo con la afirmación, contrastarlo en el portal oficial y revisar su vigencia. Toma más cuando la herramienta no muestra el pasaje, porque hay que localizar la fuente desde cero en el portal correspondiente.",
    },
    {
      q: "¿Dónde verifico normas y jurisprudencia peruana?",
      a: "Las normas pueden contrastarse en el Sistema Peruano de Información Jurídica (SPIJ) y en el portal del Congreso de la República. La jurisprudencia, en los portales oficiales del Poder Judicial y del Tribunal Constitucional. Para documentos del caso, la fuente es la versión firmada que obra en el expediente del estudio.",
    },
    {
      q: "¿Qué hago si no encuentro la fuente que citó la IA?",
      a: "Si no encuentras la fuente en el portal oficial, trata la cita como inexistente y elimínala del escrito. No intentes reconstruirla con otra búsqueda en la misma herramienta. Busca un criterio equivalente verificado o replantea el argumento, y deja nota en el expediente de la cita descartada para que nadie la reutilice.",
    },
  ],
  related: ["inteligencia-artificial-para-abogados-peru", "buscar-jurisprudencia-peruana-con-ia", "redaccion-de-escritos-legales-con-ia"],
};
