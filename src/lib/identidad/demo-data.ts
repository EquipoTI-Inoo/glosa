import type { BrandAssetRecord, DocTemplateRecord, FirmIdentity } from "@/lib/identidad/types";

/**
 * Datos de demostración de identidad (solo modo en memoria). Los archivos se
 * generan al vuelo (ver demo-assets.ts): sus `storedName` empiezan por «demo:».
 */

export const DEMO_STORED_PREFIX = "demo:";

export const DEMO_IDENTITY: FirmIdentity = {
  legalName: "Vargas & Asociados Abogados S. Civil de R. L.",
  ruc: "20601234567",
  address: "Av. Javier Prado Este 1234, of. 801, San Isidro, Lima",
  phone: "+51 1 422 5500",
  email: "contacto@vargasasociados.pe",
  website: "www.vargasasociados.pe",
  logoAssetId: "ast-demo-logo-estudio",
  updatedAt: "2026-12-20T15:00:00.000Z",
};

export type DemoAssetKey =
  | "logo-estudio"
  | "logo-andinas"
  | "logo-austral"
  | "membrete-estudio"
  | "membrete-andinas"
  | "oficio-juzgado";

const CREATED = "2026-12-20T15:00:00.000Z";

function asset(id: string, key: DemoAssetKey, purpose: BrandAssetRecord["purpose"], originalName: string, format: BrandAssetRecord["format"], mime: string, size: number): Omit<BrandAssetRecord, "firmId"> {
  return { id, purpose, originalName, storedName: `${DEMO_STORED_PREFIX}${key}`, format, mime, size, createdBy: "usr-elena", createdAt: CREATED };
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const DEMO_ASSETS: Array<Omit<BrandAssetRecord, "firmId">> = [
  asset("ast-demo-logo-estudio", "logo-estudio", "logo_estudio", "logo-vargas-asociados.svg", "svg", "image/svg+xml", 1200),
  asset("ast-demo-logo-andinas", "logo-andinas", "logo_cliente", "logo-andinas.svg", "svg", "image/svg+xml", 900),
  asset("ast-demo-logo-austral", "logo-austral", "logo_cliente", "logo-austral.svg", "svg", "image/svg+xml", 900),
  asset("ast-demo-membrete-estudio", "membrete-estudio", "plantilla", "hoja-membretada-vargas.docx", "docx", DOCX, 24000),
  asset("ast-demo-membrete-andinas", "membrete-andinas", "plantilla", "membrete-andinas.docx", "docx", DOCX, 22000),
  asset("ast-demo-oficio", "oficio-juzgado", "plantilla", "oficio-al-juzgado.docx", "docx", DOCX, 9000),
];

export const DEMO_CLIENT_LOGOS: Record<string, string> = {
  "cli-andinas": "ast-demo-logo-andinas",
  "cli-austral": "ast-demo-logo-austral",
};

export const DEMO_TEMPLATES: Array<Omit<DocTemplateRecord, "firmId">> = [
  {
    id: "tpl-demo-membrete-estudio",
    name: "Hoja membretada del estudio",
    kind: "membrete",
    clientId: null,
    assetId: "ast-demo-membrete-estudio",
    isDefault: true,
    createdBy: "usr-elena",
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "tpl-demo-membrete-andinas",
    name: "Membrete Inversiones Andinas",
    kind: "membrete",
    clientId: "cli-andinas",
    assetId: "ast-demo-membrete-andinas",
    isDefault: true,
    createdBy: "usr-elena",
    createdAt: CREATED,
    updatedAt: CREATED,
  },
  {
    id: "tpl-demo-oficio",
    name: "Oficio al juzgado",
    kind: "oficio",
    clientId: null,
    assetId: "ast-demo-oficio",
    isDefault: true,
    createdBy: "usr-elena",
    createdAt: CREATED,
    updatedAt: CREATED,
  },
];
