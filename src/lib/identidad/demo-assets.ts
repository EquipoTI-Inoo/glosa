import { jsonToDocx, type DocNode, type GeneratedLetterhead } from "@/lib/docx/export";
import { DEMO_IDENTITY, type DemoAssetKey } from "@/lib/identidad/demo-data";
import { toDocxImage } from "@/lib/identidad/raster";

/** Archivos de demostración generados al vuelo (y cacheados en memoria del proceso). */

const LOGO_ESTUDIO = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="96" viewBox="0 0 360 96">
  <rect x="4" y="4" width="88" height="88" rx="14" fill="#0F1E3D"/>
  <rect x="10" y="10" width="76" height="76" rx="10" fill="none" stroke="#C2A15A" stroke-width="2"/>
  <text x="48" y="61" text-anchor="middle" font-family="Georgia, 'Noto Serif', 'DejaVu Serif', serif" font-size="36" font-weight="700" fill="#DCCFA6">VA</text>
  <text x="108" y="48" font-family="Georgia, 'Noto Serif', 'DejaVu Serif', serif" font-size="27" font-weight="700" fill="#1B2F5B">Vargas &amp; Asociados</text>
  <rect x="108" y="58" width="44" height="2" fill="#C2A15A"/>
  <text x="160" y="64" font-family="Arial, 'Noto Sans', 'DejaVu Sans', sans-serif" font-size="11" letter-spacing="3" fill="#7A5C1E">ABOGADOS</text>
</svg>`;

const LOGO_ANDINAS = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="28" fill="#FFFFFF"/>
  <path d="M20 150 L78 62 L110 110 L132 80 L180 150 Z" fill="#1F5F57"/>
  <path d="M78 62 L92 84 L80 80 L70 90 Z" fill="#FFFFFF"/>
  <rect x="20" y="158" width="160" height="6" rx="3" fill="#C2A15A"/>
</svg>`;

const LOGO_AUSTRAL = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="28" fill="#13234A"/>
  <circle cx="100" cy="100" r="58" fill="none" stroke="#DCCFA6" stroke-width="10"/>
  <path d="M100 52 L112 100 L100 148 L88 100 Z" fill="#C2A15A"/>
</svg>`;

const SVGS: Partial<Record<DemoAssetKey, string>> = {
  "logo-estudio": LOGO_ESTUDIO,
  "logo-andinas": LOGO_ANDINAS,
  "logo-austral": LOGO_AUSTRAL,
};

function paragraph(text: string, opts: { bold?: boolean; align?: string } = {}): DocNode {
  return {
    type: "paragraph",
    attrs: opts.align ? { textAlign: opts.align } : null,
    content: text ? [{ type: "text", text, marks: opts.bold ? [{ type: "bold" }] : [] }] : [],
  };
}

const OFICIO: DocNode = {
  type: "doc",
  content: [
    paragraph("Lima, {{fecha}}", { align: "right" }),
    paragraph("OFICIO N.° ____-2026-VA", { bold: true }),
    paragraph("Señor(a) Juez(a) del {{juzgado}}"),
    paragraph("Presente.-"),
    paragraph(""),
    paragraph("Expediente: {{expediente}}", { bold: true }),
    paragraph("Materia: {{materia}}"),
    paragraph("Asunto: Remite información solicitada"),
    paragraph(""),
    paragraph("De nuestra consideración:"),
    paragraph(
      "Por medio del presente, {{estudio}}, con RUC {{ruc}}, en representación de {{cliente}}, en el proceso seguido contra {{contraparte}}, se dirige a usted para remitir la información requerida por su despacho, la que se adjunta al presente.",
      { align: "justify" },
    ),
    paragraph("Sin otro particular, quedamos de usted.", { align: "justify" }),
    paragraph(""),
    paragraph("Atentamente,"),
    paragraph(""),
    paragraph("{{abogado}}", { bold: true }),
    paragraph("{{estudio}}"),
  ],
};

async function logoImage(key: DemoAssetKey) {
  const svg = SVGS[key];
  return svg ? toDocxImage(Buffer.from(svg), "svg") : null;
}

async function generate(key: DemoAssetKey): Promise<Buffer> {
  const svg = SVGS[key];
  if (svg) return Buffer.from(svg, "utf8");
  if (key === "membrete-estudio") {
    const letterhead: GeneratedLetterhead = {
      name: DEMO_IDENTITY.legalName,
      lines: [`RUC ${DEMO_IDENTITY.ruc}`],
      // Campos que se completan al exportar con los datos guardados del estudio.
      footer: ["{{direccion}}", "{{telefono}}", "{{correo}}", "{{web}}"],
      logo: await logoImage("logo-estudio"),
    };
    return jsonToDocx("Hoja membretada", null, "{{contenido}}", { includeTitle: false, letterhead });
  }
  if (key === "membrete-andinas") {
    const letterhead: GeneratedLetterhead = {
      name: "Inversiones Andinas del Pacífico S.A.C.",
      lines: ["RUC 20512345678", "Gerencia Legal"],
      footer: ["Calle Las Begonias 415, San Isidro, Lima", "+51 1 445 2100", "legal@andinas.pe"],
      logo: await logoImage("logo-andinas"),
    };
    return jsonToDocx("Membrete Andinas", null, "{{contenido}}", { includeTitle: false, letterhead });
  }
  return jsonToDocx("Oficio al juzgado", OFICIO, "", { includeTitle: false });
}

const cache = new Map<DemoAssetKey, Promise<Buffer>>();

export function demoAssetBytes(key: string): Promise<Buffer> {
  const known = key as DemoAssetKey;
  if (!["logo-estudio", "logo-andinas", "logo-austral", "membrete-estudio", "membrete-andinas", "oficio-juzgado"].includes(known)) {
    return Promise.reject(new Error("Archivo de demostración desconocido."));
  }
  let pending = cache.get(known);
  if (!pending) {
    pending = generate(known);
    cache.set(known, pending);
    pending.catch(() => cache.delete(known));
  }
  return pending;
}
