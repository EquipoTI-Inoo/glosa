/**
 * Identidad del estudio (logo y datos de membrete), logos de clientes y
 * biblioteca de plantillas / hojas membretadas. Todo va acotado por firm_id.
 */

export type TemplateKind = "membrete" | "oficio" | "escrito" | "contrato" | "carta" | "otro";

export const TEMPLATE_KINDS: ReadonlyArray<{ id: TemplateKind; label: string }> = [
  { id: "membrete", label: "Hoja membretada" },
  { id: "oficio", label: "Plantilla de oficio" },
  { id: "escrito", label: "Escrito" },
  { id: "contrato", label: "Contrato" },
  { id: "carta", label: "Carta" },
  { id: "otro", label: "Otro" },
];

export const TEMPLATE_KIND_VALUES: readonly TemplateKind[] = TEMPLATE_KINDS.map((item) => item.id);

export function templateKindLabel(kind: TemplateKind) {
  return TEMPLATE_KINDS.find((item) => item.id === kind)?.label ?? "Otro";
}

/** Formato real del archivo (detectado por contenido, no por el nombre). */
export type AssetFormat = "png" | "jpeg" | "svg" | "docx" | "pdf";

export type AssetPurpose = "logo_estudio" | "logo_cliente" | "plantilla";

export type BrandAssetRecord = {
  id: string;
  firmId: string;
  purpose: AssetPurpose;
  originalName: string;
  /** Nombre en disco (uuid + extensión). Nunca se expone al navegador. */
  storedName: string;
  format: AssetFormat;
  mime: string;
  size: number;
  createdBy: string | null;
  createdAt: string;
};

export type FirmIdentity = {
  legalName: string;
  ruc: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  logoAssetId: string | null;
  updatedAt: string | null;
};

export type FirmIdentityPatch = Omit<FirmIdentity, "logoAssetId" | "updatedAt">;

export const EMPTY_IDENTITY: FirmIdentity = {
  legalName: "",
  ruc: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  logoAssetId: null,
  updatedAt: null,
};

export type DocTemplateRecord = {
  id: string;
  firmId: string;
  name: string;
  kind: TemplateKind;
  /** Membrete o plantilla propia de un cliente (null = de todo el estudio). */
  clientId: string | null;
  assetId: string;
  isDefault: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Plantilla con los datos públicos de su archivo (lo que ve el navegador). */
export type DocTemplateView = Omit<DocTemplateRecord, "firmId"> & {
  fileName: string;
  format: AssetFormat;
  size: number;
};

/** Hoja membretada elegida en el editor. */
export type LetterheadChoice =
  | { source: "none" }
  | { source: "firm" }
  | { source: "client"; clientId: string }
  | { source: "template"; templateId: string };
