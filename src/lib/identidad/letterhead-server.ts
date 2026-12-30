import type { Session } from "@/lib/auth/session";
import { getStore } from "@/lib/db";
import type { GeneratedLetterhead } from "@/lib/docx/export";
import { NotFoundError } from "@/lib/http";
import { buildPlaceholderValues, type PlaceholderValues } from "@/lib/identidad/placeholders";
import { toDocxImage } from "@/lib/identidad/raster";
import { readAssetBytes } from "@/lib/identidad/server";
import type { FirmIdentity, LetterheadChoice } from "@/lib/identidad/types";
import type { Client } from "@/lib/types";
import { ValidationError } from "@/lib/validation";

export type ResolvedLetterhead =
  | { kind: "none" }
  | { kind: "docx"; base: Buffer; values: PlaceholderValues; templateName: string }
  | { kind: "generated"; letterhead: GeneratedLetterhead; values: PlaceholderValues };

/** Valida la elección de membrete que envía el navegador. */
export function parseLetterheadChoice(value: unknown): LetterheadChoice {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { source: "none" };
  const raw = value as Record<string, unknown>;
  const id = (key: string) => {
    const item = raw[key];
    if (typeof item !== "string" || !item || item.length > 100) throw new ValidationError("Hoja membretada no válida.");
    return item;
  };
  if (raw.source === "firm") return { source: "firm" };
  if (raw.source === "client") return { source: "client", clientId: id("clientId") };
  if (raw.source === "template") return { source: "template", templateId: id("templateId") };
  if (raw.source === "none" || raw.source === undefined) return { source: "none" };
  throw new ValidationError("Hoja membretada no válida.");
}

async function logoFor(firmId: string, assetId: string | null | undefined) {
  if (!assetId) return null;
  const asset = await getStore().getAsset(firmId, assetId);
  if (!asset) return null;
  try {
    return await toDocxImage(await readAssetBytes(asset), asset.format);
  } catch {
    return null;
  }
}

async function firmLetterhead(session: Session, identity: FirmIdentity): Promise<GeneratedLetterhead> {
  return {
    name: identity.legalName || session.firm,
    lines: identity.ruc ? [`RUC ${identity.ruc}`] : [],
    footer: [identity.address, identity.phone, identity.email, identity.website].filter(Boolean),
    logo: await logoFor(session.firmId, identity.logoAssetId),
  };
}

async function clientLetterhead(firmId: string, client: Client): Promise<GeneratedLetterhead> {
  return {
    name: client.name,
    lines: client.taxId ? [`${client.kind === "Persona Natural" ? "DNI" : "RUC"} ${client.taxId}`] : [],
    footer: [client.phone, client.email].filter(Boolean),
    logo: await logoFor(firmId, client.logoAssetId),
  };
}

/**
 * Resuelve la hoja membretada para exportar. Todo se busca dentro del estudio de
 * la sesión: un cliente o plantilla de otro estudio lanza NotFoundError (404).
 */
export async function resolveLetterhead(session: Session, choice: LetterheadChoice): Promise<ResolvedLetterhead> {
  if (choice.source === "none") return { kind: "none" };
  const store = getStore();
  const identity = (await store.getFirmIdentity(session.firmId)) ?? null;
  if (!identity) throw new NotFoundError("Estudio no encontrado.");

  if (choice.source === "firm") {
    return {
      kind: "generated",
      letterhead: await firmLetterhead(session, identity),
      values: buildPlaceholderValues({ identity, firmName: session.firm, userName: session.name }),
    };
  }

  if (choice.source === "client") {
    const client = await store.getClient(session.firmId, choice.clientId);
    if (!client) throw new NotFoundError("Cliente no encontrado.");
    return {
      kind: "generated",
      letterhead: await clientLetterhead(session.firmId, client),
      values: buildPlaceholderValues({ identity, firmName: session.firm, client, userName: session.name }),
    };
  }

  const template = await store.getTemplate(session.firmId, choice.templateId);
  if (!template) throw new NotFoundError("Hoja membretada no encontrada.");
  if (template.kind !== "membrete") throw new ValidationError("La plantilla elegida no es una hoja membretada.");
  const client = template.clientId ? await store.getClient(session.firmId, template.clientId) : null;
  const values = buildPlaceholderValues({ identity, firmName: session.firm, client, userName: session.name });
  if (template.format === "docx") {
    const asset = await store.getAsset(session.firmId, template.assetId);
    if (!asset) throw new NotFoundError("Archivo de la hoja membretada no encontrado.");
    return { kind: "docx", base: await readAssetBytes(asset), values, templateName: template.name };
  }
  // PDF de referencia: no se puede usar como base de Word; se generan encabezado y pie con los datos guardados.
  return {
    kind: "generated",
    letterhead: client ? await clientLetterhead(session.firmId, client) : await firmLetterhead(session, identity),
    values,
  };
}
