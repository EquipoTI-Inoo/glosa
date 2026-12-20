import { citationsFromIds } from "@/lib/citations";
import type { Conversation } from "@/lib/types";

export const seedConversations: Conversation[] = [
  {
    id: "conv-0142",
    matterId: "mat-0142",
    title: "Revisión del arrendamiento de Miraflores",
    updatedAt: "2026-12-18T16:20:00.000Z",
    pinned: true,
    status: "lista",
    messages: [
      {
        id: "m1",
        role: "user",
        content: "Revisa el contrato de arrendamiento de Miraflores y dime qué no cuadra.",
        createdAt: "2026-12-18T16:18:00.000Z",
      },
      {
        id: "m2",
        role: "assistant",
        content:
          "El plazo está invertido (termina antes de empezar) y además se habla de 12 y de 24 meses. La renta aparece en S/ y en US$. La penalidad del 80% diario es manifiestamente excesiva [1], y el convenio arbitral solo dice «arbitraje» [2]. Falta también una cláusula de datos personales [3].",
        createdAt: "2026-12-18T16:20:00.000Z",
        citations: citationsFromIds(["jur-pj-pen-02", "jur-doc-arb-10", "jur-doc-dat-11"]),
        steps: [
          { id: "plan", title: "Planificación", detail: "Revisar plazo, renta, penalidad y fuero.", status: "hecho" },
          { id: "sources", title: "Consulta de fuentes", detail: "Cruzar con corpus de demostración.", status: "hecho" },
          { id: "draft", title: "Borrador", detail: "Informe de hallazgos para el asociado.", status: "hecho" },
        ],
      },
    ],
  },
  {
    id: "conv-0097",
    matterId: "mat-0097",
    title: "NDA para due diligence",
    updatedAt: "2026-12-16T11:05:00.000Z",
    status: "lista",
    messages: [
      {
        id: "m3",
        role: "user",
        content: "¿Qué no puede faltar en el NDA si el data room tiene planillas?",
        createdAt: "2026-12-16T11:04:00.000Z",
      },
      {
        id: "m4",
        role: "assistant",
        content:
          "Si hay planillas o DNI, el NDA debe tratar esos datos solo para la evaluación, con acceso restringido y deber de devolución. La Ley 29733 exige finalidad y seguridad [1].",
        createdAt: "2026-12-16T11:05:00.000Z",
        citations: citationsFromIds(["jur-doc-dat-11"]),
      },
    ],
  },
];
