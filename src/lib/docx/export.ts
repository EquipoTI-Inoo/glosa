import { Document, Packer, Paragraph, TextRun } from "docx";

export async function textToDocx(title: string, body: string) {
  const paragraphs = body.split(/\n/).map((line) => {
    const heading = /^(CONTRATO|ACUERDO|PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA|SÉPTIMA|SEPTIMA|OCTAVA|NOVENA|[A-ZÁÉÍÓÚÑ ]{8,})$/.test(
      line.trim(),
    );
    return new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: line || " ",
          bold: heading,
          font: "Times New Roman",
          size: heading ? 24 : 22,
        }),
      ],
    });
  });

  const doc = new Document({
    creator: "Glosa",
    title,
    description: "Documento generado por Glosa. Requiere revisión de un abogado.",
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: title,
                bold: true,
                font: "Times New Roman",
                size: 28,
              }),
            ],
          }),
          ...paragraphs,
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}
