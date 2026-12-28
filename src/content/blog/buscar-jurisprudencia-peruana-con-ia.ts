import type { BlogPost } from "@/lib/blog/types";

export const post: BlogPost = {
  slug: "buscar-jurisprudencia-peruana-con-ia",
  title: "Buscar jurisprudencia peruana con IA: cómo encontrar criterios relevantes y comprobar su fuente",
  seoTitle: "Buscar jurisprudencia peruana con IA: guía | LexIA",
  shortTitle: "Buscar jurisprudencia peruana con IA",
  description:
    "Cómo buscar jurisprudencia peruana con IA: consulta por materia y sentido del fallo, verifica expediente y órgano, y contrasta en portales oficiales.",
  excerpt:
    "Cómo formular búsquedas útiles de jurisprudencia con IA, qué datos comprobar en cada resolución y por qué la fuente oficial sigue siendo el punto final.",
  category: "Jurisprudencia",
  tags: ["Jurisprudencia", "Búsqueda", "Fuentes oficiales"],
  keyword: "buscar jurisprudencia peruana con IA",
  cover: "/fotos/ciudad-anochecer.jpg",
  coverAlt: "Vista de una ciudad al anochecer, fotografía ilustrativa",
  publishedAt: "2026-12-28",
  updatedAt: "2026-12-28",
  intro:
    "Encontrar el criterio jurisprudencial que sostiene un argumento puede tomar horas: buscar por términos, abrir resoluciones, descartar las que no aplican y volver a empezar. La inteligencia artificial puede acortar ese camino entendiendo la pregunta en lenguaje natural y ordenando resultados por relevancia, pero no reemplaza la comprobación en la fuente oficial.",
  quickAnswer:
    "La IA ayuda a buscar jurisprudencia peruana porque entiende consultas en lenguaje natural, filtra por materia, órgano, periodo y sentido del fallo, y resume cada resolución con el fundamento relevante. Aun así, el número de expediente, el órgano y la vigencia del criterio deben comprobarse en los portales oficiales del Poder Judicial y del Tribunal Constitucional.",
  body: `
## ¿Cómo ayuda la IA a buscar jurisprudencia?

La IA ayuda a buscar jurisprudencia en tres momentos: interpreta la consulta aunque no uses los términos exactos de la resolución, ordena los resultados por relevancia para tu caso y resume el fundamento aplicable. Esto reduce el tiempo de lectura, pero cada criterio encontrado debe verificarse en la fuente oficial antes de citarlo.

La búsqueda tradicional por palabras clave obliga a adivinar cómo redactó el tribunal su razonamiento. Si buscas "despido por pérdida de confianza" y la sentencia habla de "falta grave por quebrantamiento de la buena fe laboral", puede que no aparezca. Los sistemas con IA trabajan con el **significado** de la consulta, no solo con las palabras, y por eso encuentran resultados relacionados aunque el vocabulario sea distinto.

## Fuentes oficiales de consulta en Perú

Cualquier búsqueda asistida debe terminar en una fuente oficial. Las principales para jurisprudencia y normas son:

| Fuente | Qué encontrarás | Portal |
|---|---|---|
| Poder Judicial | Resoluciones judiciales, casaciones, plenos jurisdiccionales | [pj.gob.pe](https://www.pj.gob.pe) |
| Tribunal Constitucional | Sentencias y autos en procesos constitucionales | [tc.gob.pe](https://www.tc.gob.pe) |
| Sistema Peruano de Información Jurídica | Legislación nacional y su texto actualizado | [spij.minjus.gob.pe](https://spij.minjus.gob.pe) |
| Congreso de la República | Leyes y su archivo | [congreso.gob.pe](https://www.congreso.gob.pe) |
| Plataforma del Estado | Normas y resoluciones de entidades públicas, como Indecopi o el Tribunal Fiscal | [gob.pe](https://www.gob.pe) |

Además, muchas entidades administrativas publican sus propios precedentes. El [directorio de fuentes jurídicas de LexIA](/fuentes-juridicas) reúne 2,295 nombres de entidades peruanas como referencia para orientar la búsqueda.

## Cómo formular una búsqueda: materia, sentido del fallo y periodo

Una buena consulta reduce el ruido. Antes de buscar, define:

1. **La materia y el problema jurídico concreto.** No "contratos", sino "resolución de contrato de arrendamiento por falta de pago con cláusula resolutoria expresa".
2. **El órgano.** ¿Te interesa la Corte Suprema, el Tribunal Constitucional, una sala superior o un tribunal administrativo?
3. **El sentido del fallo.** ¿Buscas resoluciones que declaran fundada o infundada la pretensión? Esto ayuda a construir el argumento y a anticipar el contrario.
4. **El periodo.** Los criterios cambian; limitar por fecha evita apoyarse en posiciones superadas.
5. **Los hechos clave.** Añadir un hecho distintivo (por ejemplo, "con garantía mobiliaria") afina los resultados.

Ejemplo de consulta bien formulada:

> Casaciones de la Corte Suprema de los últimos cinco años sobre resolución de contrato por cláusula resolutoria expresa en arrendamientos comerciales, que declaren fundada la demanda.

También puedes usar operadores lógicos cuando la herramienta los admite: Y para exigir dos términos, O para alternativas y NO para excluir.

## ¿Qué datos de una resolución hay que verificar antes de citarla?

Antes de citar una resolución hay que verificar el número de expediente o de casación, el órgano que la emitió, la fecha, el fundamento exacto que se invoca y si el criterio sigue vigente. Estos datos se comprueban en el portal oficial del órgano; un resumen generado por IA no es suficiente para citar.

Lista de comprobación:

- **Número y tipo de resolución**, con el formato propio del órgano.
- **Órgano emisor**: sala, pleno o tribunal.
- **Fecha** de emisión y, si corresponde, de publicación.
- **Fundamento citado**: número de fundamento o considerando, con su texto literal.
- **Carácter del criterio**: si es precedente vinculante, doctrina jurisprudencial o un criterio aislado.
- **Vigencia**: si fue ratificado, modificado o superado por una resolución posterior.

Recuerda que un resumen puede omitir matices decisivos, como un voto singular o una precisión sobre los hechos. Lee siempre el fundamento completo.

## Búsqueda y analytics en LexIA

El módulo de [jurisprudencia y normas de LexIA](/funcionalidades/jurisprudencia-y-normas) permite buscar con operadores lógicos y filtros por materia, órgano, periodo y sentido del fallo. Los resultados muestran el fundamento relevante y un panel de analytics que resume, por ejemplo, la distribución de resultados por sentido del fallo o por año.

**Aviso importante:** el corpus de jurisprudencia y normas del MVP de LexIA es de demostración; las fichas y los números de expediente son ilustrativos. Verifica siempre en la fuente oficial antes de usar un criterio.

Cuando encuentres un criterio útil, puedes llevarlo a la conversación con Alexia para relacionarlo con los documentos del caso, siempre con la cita enlazada al pasaje.

## Errores comunes al buscar jurisprudencia con IA

- **Citar el resumen en lugar del fundamento.** El resumen es una ayuda de lectura, no la fuente.
- **No filtrar por órgano.** Mezclar criterios de distintas instancias debilita el argumento.
- **Ignorar las resoluciones en contra.** Conocerlas permite anticipar la defensa contraria.
- **Olvidar la fecha.** Un criterio antiguo puede haber sido superado.
- **Confiar en números de expediente sin verificarlos.** Es el error más grave; la guía sobre [cómo verificar citas de una IA jurídica](/blog/como-verificar-citas-ia-juridica) explica el procedimiento completo.
`,
  faq: [
    {
      q: "¿Puedo citar una resolución que encontré con IA sin revisar el original?",
      a: "No es recomendable. Un resumen generado por IA puede omitir matices, confundir números de expediente o atribuir un criterio al órgano equivocado. Antes de citar, abre la resolución en el portal oficial del Poder Judicial o del Tribunal Constitucional, lee el fundamento completo y confirma que el criterio siga vigente.",
    },
    {
      q: "¿Qué ventaja tiene buscar jurisprudencia con IA frente a palabras clave?",
      a: "La búsqueda con IA entiende el significado de la consulta, por lo que encuentra resoluciones relevantes aunque usen términos distintos a los tuyos. También permite combinar filtros por materia, órgano, periodo y sentido del fallo, y resume el fundamento aplicable, lo que reduce el tiempo de lectura antes de la verificación.",
    },
    {
      q: "¿LexIA incluye toda la jurisprudencia peruana?",
      a: "No. El corpus de jurisprudencia y normas del MVP de LexIA es de demostración y sus fichas son ilustrativas. LexIA ofrece además un directorio de 2,295 entidades peruanas como referencia para orientar la búsqueda. Toda resolución debe contrastarse en el portal oficial correspondiente antes de citarla en un escrito.",
    },
  ],
  related: ["como-verificar-citas-ia-juridica", "inteligencia-artificial-para-abogados-peru", "redaccion-de-escritos-legales-con-ia"],
};
