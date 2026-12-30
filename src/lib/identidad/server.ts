import { randomBytes } from "node:crypto";
import { getStore } from "@/lib/db";
import type { Session } from "@/lib/auth/session";
import { canManageBranding } from "@/lib/auth/session";
import { emailError, phoneError } from "@/lib/forms/validate";
import { readStoredFile, removeStoredFile, saveBytes } from "@/lib/storage";
import { DEMO_STORED_PREFIX } from "@/lib/identidad/demo-data";
import { checkUpload, formatExtension, type FileCheck } from "@/lib/identidad/files";
import type { AssetFormat, AssetPurpose, BrandAssetRecord, FirmIdentityPatch } from "@/lib/identidad/types";
import { ValidationError } from "@/lib/validation";

export { canManageBranding };

/** Bytes de un archivo de identidad (los de demostración se generan al vuelo). */
export async function readAssetBytes(asset: Pick<BrandAssetRecord, "storedName">): Promise<Buffer> {
  if (asset.storedName.startsWith(DEMO_STORED_PREFIX)) {
    const { demoAssetBytes } = await import("@/lib/identidad/demo-assets");
    return demoAssetBytes(asset.storedName.slice(DEMO_STORED_PREFIX.length));
  }
  return readStoredFile(asset.storedName);
}

/** Lee el campo `file` de un formulario multipart y lo valida. */
export async function readUploadedFile(
  form: FormData,
  allowed: readonly AssetFormat[],
  maxBytes: number,
): Promise<{ check: FileCheck; name: string }> {
  const file = form.get("file");
  if (!(file instanceof File)) return { check: { ok: false, error: "Adjunte un archivo.", status: 400 }, name: "" };
  if (file.size > maxBytes) {
    return {
      check: { ok: false, error: `El archivo supera el tamaño máximo de ${Math.round(maxBytes / (1024 * 1024))} MB.`, status: 413 },
      name: file.name,
    };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  return { check: checkUpload({ name: file.name, type: file.type, bytes }, allowed, maxBytes), name: file.name };
}

/** Guarda en disco y registra el archivo. Si falla el registro, borra el archivo. */
export async function storeAsset(input: {
  session: Pick<Session, "firmId" | "id">;
  purpose: AssetPurpose;
  name: string;
  check: Extract<FileCheck, { ok: true }>;
}): Promise<BrandAssetRecord> {
  const stored = await saveBytes(input.check.bytes, formatExtension(input.check.format));
  const record: BrandAssetRecord = {
    id: `ast-${randomBytes(9).toString("hex")}`,
    firmId: input.session.firmId,
    purpose: input.purpose,
    originalName: (input.name || `archivo${formatExtension(input.check.format)}`).replace(/[\\/\0]/g, "_").slice(0, 200),
    storedName: stored.storedName,
    format: input.check.format,
    mime: input.check.mime,
    size: stored.size,
    createdBy: input.session.id,
    createdAt: new Date().toISOString(),
  };
  try {
    return await getStore().createAsset(record);
  } catch (error) {
    await removeStoredFile(stored.storedName);
    throw error;
  }
}

/** Borra registro y archivo de un asset del estudio (ignora los de demostración en disco). */
export async function discardAsset(firmId: string, assetId: string | null | undefined) {
  if (!assetId) return;
  const removed = await getStore().deleteAsset(firmId, assetId);
  if (removed && !removed.storedName.startsWith(DEMO_STORED_PREFIX)) await removeStoredFile(removed.storedName);
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function websiteError(value: string) {
  if (!value) return null;
  const clean = value.replace(/^https?:\/\//i, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(clean) ? null : "Ingresa una web válida, por ejemplo www.estudio.pe.";
}

/** Valida los datos de membrete. Lanza ValidationError con el primer problema. */
export function parseIdentityInput(body: Record<string, unknown>): FirmIdentityPatch {
  const patch: FirmIdentityPatch = {
    legalName: text(body.legalName, 200),
    ruc: text(body.ruc, 20).replace(/\s+/g, ""),
    address: text(body.address, 300),
    phone: text(body.phone, 40),
    email: text(body.email, 200).toLowerCase(),
    website: text(body.website, 200),
  };
  if (patch.ruc && !/^\d{11}$/.test(patch.ruc)) throw new ValidationError("El RUC debe tener exactamente 11 dígitos numéricos.");
  const mail = emailError(patch.email);
  if (mail) throw new ValidationError(mail);
  const phone = phoneError(patch.phone);
  if (phone) throw new ValidationError(phone);
  const web = websiteError(patch.website);
  if (web) throw new ValidationError(web);
  return patch;
}

/** URL pública (autenticada) de un archivo de identidad. */
export function assetUrl(assetId: string | null | undefined) {
  return assetId ? `/api/identidad/archivos/${encodeURIComponent(assetId)}` : null;
}
