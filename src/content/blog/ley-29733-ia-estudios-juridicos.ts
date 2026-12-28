import type { BlogPost } from "@/lib/blog/types";

export const post: BlogPost = {
  slug: "ley-29733-ia-estudios-juridicos",
  title: "Ley N.º 29733 e inteligencia artificial en estudios jurídicos: confidencialidad y secreto profesional",
  seoTitle: "Ley 29733 e IA en estudios jurídicos: claves | LexIA",
  shortTitle: "Ley 29733 e IA en estudios jurídicos",
  description:
    "Qué implica la Ley N.º 29733 cuando un estudio usa IA: principios, secreto profesional, derechos ARCO y preguntas clave para el proveedor tecnológico.",
  excerpt:
    "Los principios de la Ley de Protección de Datos Personales aplicados al uso de IA en un estudio, la relación con el secreto profesional y una lista de preguntas para evaluar proveedores.",
  category: "Seguridad y datos",
  tags: ["Ley 29733", "Datos personales", "Secreto profesional"],
  keyword: "Ley 29733 inteligencia artificial estudios jurídicos",
  cover: "/fotos/reunion-ventana.jpg",
  coverAlt: "Reunión de trabajo junto a una ventana, fotografía ilustrativa",
  publishedAt: "2026-12-28",
  updatedAt: "2026-12-28",
  intro:
    "Cuando un estudio jurídico carga contratos, demandas o correos en una herramienta de inteligencia artificial, está tratando datos personales de sus clientes y de terceros. Eso activa obligaciones de la Ley N.º 29733, Ley de Protección de Datos Personales, y se suma al deber de reserva propio de la profesión. Este artículo ordena los puntos que conviene revisar, sin sustituir el análisis jurídico de cada caso.",
  quickAnswer:
    "La Ley N.º 29733 exige que un estudio que usa IA trate los datos personales con una finalidad determinada, de forma proporcional y con medidas de seguridad, informando a los titulares y respetando sus derechos ARCO. Además, el secreto profesional obliga a elegir proveedores que separen la información por estudio y no reutilicen los documentos.",
  body: `
## ¿Qué exige la Ley N.º 29733 cuando un estudio usa IA?

La Ley N.º 29733 no regula la inteligencia artificial de forma específica, pero se aplica a todo tratamiento de datos personales, y usar una herramienta de IA con documentos de clientes es un tratamiento. El estudio debe respetar los principios de la ley, informar a los titulares, garantizar sus derechos y adoptar medidas de seguridad, también frente a sus proveedores.

El marco normativo básico está formado por la Ley N.º 29733 y su reglamento, aprobado por el [Decreto Supremo N.º 016-2024-JUS](https://www.gob.pe/institucion/anpd/normas-legales/6554453-16-2024-jus), que reemplazó al reglamento anterior de 2013. La autoridad competente es la [Autoridad Nacional de Protección de Datos Personales (ANPD)](https://www.gob.pe/institucion/anpd), adscrita al Ministerio de Justicia y Derechos Humanos. El texto de las normas puede consultarse en el [SPIJ](https://spij.minjus.gob.pe).

Algunos conceptos de la ley que aparecen al usar IA:

| Concepto | Qué significa en la práctica del estudio |
|---|---|
| Titular de datos | El cliente, la contraparte, testigos o trabajadores cuyos datos figuran en los documentos |
| Titular del banco de datos | Normalmente, el estudio que decide para qué se usan los datos |
| Encargado del tratamiento | El proveedor que procesa los datos por cuenta del estudio, como una plataforma de IA |
| Flujo transfronterizo | Envío de datos a servidores o proveedores fuera del Perú |
| Datos sensibles | Datos de salud, origen, ingresos, entre otros, que exigen mayor cuidado |

## Principios de finalidad, proporcionalidad y seguridad

La ley enumera varios principios rectores (legalidad, consentimiento, finalidad, proporcionalidad, calidad, seguridad, disposición de recurso y nivel de protección adecuado). Tres de ellos tienen una traducción directa al uso de IA:

**Finalidad.** Los datos se tratan para una finalidad determinada y explícita. Si un cliente entregó documentos para que el estudio lo asesore en un arbitraje, usarlos para entrenar un modelo comercial de terceros sería una finalidad distinta.

**Proporcionalidad.** Solo deben tratarse los datos necesarios. En la práctica: no cargar el expediente completo si basta con el contrato, y anonimizar cuando la tarea lo permita.

**Seguridad.** El titular del banco de datos y el encargado deben adoptar medidas técnicas, organizativas y legales que garanticen la seguridad de los datos. Con un proveedor de IA, esto implica preguntar por control de acceso, separación de la información y registro de actividad.

## Secreto profesional y documentos de clientes

El secreto profesional tiene reconocimiento constitucional: el artículo 2, inciso 18, de la [Constitución Política del Perú](https://www.congreso.gob.pe) reconoce el derecho a guardar el secreto profesional, y las normas de ética de la abogacía desarrollan el deber de reserva. Esto va más allá de los datos personales: protege toda la información confiada por el cliente, incluida la estrategia del caso.

Para un estudio, la consecuencia es clara: la elección de una herramienta de IA es también una decisión sobre quién puede acceder a información reservada. Antes de cargar documentos conviene saber:

- Si la información se separa por estudio y por perfil dentro de la herramienta.
- Si los documentos se usan solo para asistir al equipo o también para mejorar modelos de terceros.
- Quién puede ver las consultas y respuestas, y si queda registro.
- Qué ocurre con los documentos al terminar la relación con el proveedor.

## ¿Qué preguntas debe hacer un estudio a un proveedor de IA?

Un estudio debe preguntar al proveedor de IA cómo se separa la información entre estudios, quién accede a ella, si los documentos se usan para entrenar modelos, dónde se procesan y almacenan los datos, qué medidas de seguridad aplica y cómo se atienden las solicitudes de derechos ARCO. Las respuestas deben constar por escrito.

Lista de verificación para la evaluación:

1. **Separación de la información:** ¿cada estudio tiene un espacio aislado? ¿Hay permisos por perfil?
2. **Uso de los documentos:** ¿se usan para entrenar modelos? ¿Lo dice la política de privacidad o el contrato?
3. **Ubicación del tratamiento:** ¿hay flujo transfronterizo? ¿Hacia qué países y con qué garantías?
4. **Subencargados:** ¿qué terceros intervienen (por ejemplo, proveedores del modelo de lenguaje)?
5. **Seguridad:** ¿qué medidas técnicas y organizativas se aplican y cuáles están documentadas?
6. **Registro:** ¿queda constancia de quién consultó o modificó cada documento?
7. **Derechos ARCO:** ¿cómo se atiende una solicitud de acceso, rectificación, cancelación u oposición?
8. **Fin de la relación:** ¿cómo se devuelven o eliminan los datos?
9. **Incidentes:** ¿cómo y en qué plazo se notifica un incidente de seguridad?

Desconfía de respuestas genéricas como "cumplimos con todas las normas". Pide la política de privacidad, las condiciones contractuales y, si corresponde, documentación técnica.

## Derechos ARCO cuando hay IA de por medio

Los titulares de datos conservan sus derechos de acceso, rectificación, cancelación y oposición (ARCO) aunque sus datos estén en una herramienta de IA. El estudio debe poder responder: qué datos tiene, en qué herramientas los trata y cómo corregirlos o eliminarlos. Esto es más fácil si la herramienta organiza la información por cliente y por expediente.

## Cómo aborda LexIA la confidencialidad

Según la [política de privacidad de LexIA](/privacidad), el acceso a la plataforma requiere cuenta del estudio, la información se separa por estudio y con permisos por perfil, y **los documentos del estudio se usan para asistir a su equipo y no para entrenar modelos públicos**. La política también describe cómo ejercer los derechos ARCO. El resumen de estas medidas está en la página de [seguridad](/seguridad).

Además, LexIA aplica supervisión humana en todo el flujo: Alexia propone y el abogado decide, de modo que ningún documento sale del estudio sin revisión.

## Buenas prácticas internas del estudio

- Actualiza tu aviso de privacidad para mencionar el uso de herramientas tecnológicas en la prestación del servicio.
- Define qué tipos de documentos pueden cargarse y cuáles requieren anonimización previa.
- Limita el acceso por perfil: no todos necesitan ver todos los expedientes.
- Registra en un inventario qué herramientas tratan datos de clientes.
- Revisa periódicamente las condiciones de tus proveedores.

Para una visión general de cómo incorporar IA en el estudio, revisa la guía sobre [inteligencia artificial para abogados en Perú](/blog/inteligencia-artificial-para-abogados-peru).

> Este artículo es informativo y no reemplaza la revisión de la normativa vigente ni el análisis jurídico de cada caso.
`,
  faq: [
    {
      q: "¿La Ley N.º 29733 prohíbe usar inteligencia artificial en un estudio?",
      a: "No. La Ley N.º 29733 no prohíbe el uso de inteligencia artificial, pero exige que todo tratamiento de datos personales respete sus principios, como finalidad, proporcionalidad y seguridad. El estudio debe informar a los titulares, atender sus derechos ARCO y asegurarse de que sus proveedores apliquen medidas adecuadas de protección.",
    },
    {
      q: "¿Un proveedor de IA es encargado del tratamiento de datos?",
      a: "Normalmente sí. Cuando una plataforma de IA procesa documentos por cuenta del estudio, actúa como encargado del tratamiento, mientras que el estudio sigue siendo responsable de decidir la finalidad. Por eso conviene que el contrato con el proveedor precise el uso permitido de los datos, las medidas de seguridad y el destino de la información al terminar.",
    },
    {
      q: "¿Qué norma reglamenta actualmente la Ley N.º 29733?",
      a: "La Ley N.º 29733 está reglamentada por el Decreto Supremo N.º 016-2024-JUS, publicado en noviembre de 2024, que reemplazó al reglamento aprobado en 2013. Antes de tomar decisiones, consulta el texto vigente en el SPIJ o en el portal de la Autoridad Nacional de Protección de Datos Personales y revisa las modificaciones posteriores.",
    },
  ],
  related: ["inteligencia-artificial-para-abogados-peru", "revision-de-contratos-con-ia", "como-verificar-citas-ia-juridica"],
};
