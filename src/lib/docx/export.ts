import {
  AlignmentType,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ILevelsOptions,
} from "docx";

type Mark = { type: string; attrs?: Record<string, unknown> };
type DocNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: Mark[];
};

const ALIGN: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

function runFromText(text: string, marks: Mark[] = []) {
  const style = marks.find((mark) => mark.type === "textStyle")?.attrs ?? {};
  const highlight = marks.find((mark) => mark.type === "highlight")?.attrs?.color;
  const citation = marks.some((mark) => mark.type === "citation");
  const color = citation ? "254A7C" : typeof style.color === "string" ? style.color.replace("#", "") : undefined;
  const size = typeof style.fontSize === "string" ? Number.parseInt(style.fontSize, 10) * 2 : 22;
  return new TextRun({
    text,
    bold: marks.some((mark) => mark.type === "bold"),
    italics: marks.some((mark) => mark.type === "italic"),
    underline: marks.some((mark) => mark.type === "underline") ? {} : undefined,
    strike: marks.some((mark) => mark.type === "strike"),
    font: typeof style.fontFamily === "string" ? style.fontFamily : "Times New Roman",
    size: Number.isFinite(size) ? size : 22,
    color,
    highlight: typeof highlight === "string" ? "yellow" : undefined,
  });
}

function inlineRuns(nodes: DocNode[] | undefined): TextRun[] {
  if (!nodes?.length) return [new TextRun({ text: "", font: "Times New Roman", size: 22 })];
  const runs: TextRun[] = [];
  for (const node of nodes) {
    if (node.type === "text" && node.text) runs.push(runFromText(node.text, node.marks));
    else if (node.type === "hardBreak") runs.push(new TextRun({ break: 1 }));
    else if (node.content) runs.push(...inlineRuns(node.content));
  }
  return runs.length ? runs : [new TextRun({ text: "", font: "Times New Roman", size: 22 })];
}

function paragraphFrom(node: DocNode, extra?: { bullet?: boolean; numbering?: boolean; level?: number }) {
  const align = typeof node.attrs?.textAlign === "string" ? ALIGN[node.attrs.textAlign] : undefined;
  const heading =
    node.type === "heading"
      ? node.attrs?.level === 1
        ? HeadingLevel.HEADING_1
        : node.attrs?.level === 2
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3
      : undefined;
  return new Paragraph({
    heading,
    alignment: align,
    spacing: { after: 160, line: 360 },
    bullet: extra?.bullet ? { level: extra.level ?? 0 } : undefined,
    numbering: extra?.numbering ? { reference: "glosa-numbering", level: extra.level ?? 0 } : undefined,
    children: inlineRuns(node.content),
  });
}

function blocksFrom(nodes: DocNode[] | undefined, level = 0): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  for (const node of nodes ?? []) {
    if (node.type === "paragraph" || node.type === "heading") out.push(paragraphFrom(node));
    else if (node.type === "bulletList" || node.type === "orderedList") {
      for (const item of node.content ?? []) {
        for (const child of item.content ?? []) {
          if (child.type === "paragraph") {
            out.push(
              paragraphFrom(child, {
                bullet: node.type === "bulletList",
                numbering: node.type === "orderedList",
                level,
              }),
            );
          } else if (child.type === "bulletList" || child.type === "orderedList") {
            out.push(...blocksFrom([child], level + 1));
          }
        }
      }
    } else if (node.type === "table") {
      out.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: (node.content ?? []).map(
            (row) =>
              new TableRow({
                children: (row.content ?? []).map(
                  (cell) =>
                    new TableCell({
                      children: blocksFrom(cell.content).filter((item): item is Paragraph => item instanceof Paragraph),
                    }),
                ),
              }),
          ),
        }),
      );
    } else if (node.content) {
      out.push(...blocksFrom(node.content, level));
    }
  }
  return out;
}

function textParagraphs(body: string) {
  return body.split(/\n/).map((line) => {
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
}

const numberingLevels: ILevelsOptions[] = [0, 1, 2].map((level) => ({
  level,
  format: LevelFormat.DECIMAL,
  text: `%${level + 1}.`,
  alignment: AlignmentType.LEFT,
}));

export async function textToDocx(title: string, body: string) {
  return jsonToDocx(title, null, body);
}

export async function jsonToDocx(title: string, json: DocNode | null, fallbackText = "") {
  const children = json?.content?.length ? blocksFrom(json.content) : textParagraphs(fallbackText);
  const doc = new Document({
    creator: "LexIA",
    title,
    description: "Documento generado por LexIA. Requiere revisión de un abogado.",
    numbering: {
      config: [{ reference: "glosa-numbering", levels: numberingLevels }],
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, bottom: 1134, left: 1418, right: 1418 },
          },
        },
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
          ...children,
        ],
      },
    ],
  });
  return Packer.toBuffer(doc);
}
