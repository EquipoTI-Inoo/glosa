import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, randomInt } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";
import { authSecret } from "@/lib/runtime";

/**
 * Verificación en dos pasos con TOTP (RFC 6238): SHA-1, 6 dígitos, 30 s.
 * Es lo que entienden Google Authenticator, Authy, 1Password, Microsoft Authenticator, etc.
 *
 * Nada de este módulo registra secretos ni códigos en logs.
 */

export const TOTP_ISSUER = "LexIA";
export const TOTP_DIGITS = 6;
export const TOTP_PERIOD = 30;
/** ±1 paso (±30 s) de tolerancia por desfase de reloj del teléfono. */
export const TOTP_WINDOW = 1;
export const RECOVERY_CODE_COUNT = 10;
/** El secreto pendiente (QR mostrado pero sin confirmar) caduca a los 15 minutos. */
export const TOTP_PENDING_TTL_MS = 15 * 60 * 1000;

function buildTotp(secretBase32: string, label = "usuario") {
  return new TOTP({
    issuer: TOTP_ISSUER,
    label,
    secret: Secret.fromBase32(secretBase32),
    algorithm: "SHA1",
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD,
  });
}

/** Secreto aleatorio de 160 bits en base32 (sin relleno), apto para ingresarlo a mano. */
export function generateTotpSecret() {
  return new Secret({ size: 20 }).base32;
}

/** Clave manual agrupada de 4 en 4 para leerla con facilidad. */
export function formatManualKey(secretBase32: string) {
  return secretBase32.replace(/(.{4})/g, "$1 ").trim();
}

export function totpUri(secretBase32: string, accountLabel: string) {
  return buildTotp(secretBase32, accountLabel).toString();
}

/** QR generado en el servidor como data URL (PNG); el navegador no recibe nada más que la imagen y la clave manual. */
export async function totpQrDataUrl(secretBase32: string, accountLabel: string) {
  return QRCode.toDataURL(totpUri(secretBase32, accountLabel), {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 220,
    color: { dark: "#0A1428", light: "#FFFFFF" },
  });
}

/** Útil en tests: genera el código vigente para un instante dado. */
export function generateTotpCode(secretBase32: string, timestamp = Date.now()) {
  return buildTotp(secretBase32).generate({ timestamp });
}

export function totpStep(timestamp = Date.now()) {
  return Math.floor(timestamp / 1000 / TOTP_PERIOD);
}

export function normalizeTotpCode(value: string) {
  return value.replace(/[\s-]/g, "");
}

export function looksLikeTotpCode(value: string) {
  return new RegExp(`^\\d{${TOTP_DIGITS}}$`).test(normalizeTotpCode(value));
}

/**
 * Verifica un código dentro de la ventana. Devuelve el paso (contador) que
 * coincidió, o null. `afterStep` rechaza pasos ya usados (anti-replay).
 */
export function verifyTotpCode(
  secretBase32: string,
  code: string,
  options: { timestamp?: number; window?: number; afterStep?: number | null } = {},
) {
  const token = normalizeTotpCode(code);
  if (!looksLikeTotpCode(token)) return null;
  const timestamp = options.timestamp ?? Date.now();
  const delta = buildTotp(secretBase32).validate({
    token,
    timestamp,
    window: options.window ?? TOTP_WINDOW,
    afterCounter: options.afterStep ?? undefined,
  });
  if (delta === null) return null;
  return totpStep(timestamp) + delta;
}

// ─── Cifrado del secreto en reposo ─────────────────────────────────────────

const ENCRYPTION_VERSION = "v1";

/**
 * Clave AES-256 derivada con HKDF-SHA256 de TOTP_ENCRYPTION_KEY (si está
 * definida) o de AUTH_SECRET. Si cambia el material de origen, los secretos
 * guardados dejan de poder descifrarse y cada usuario debe reactivar el 2FA.
 */
function encryptionKey() {
  const material = process.env.TOTP_ENCRYPTION_KEY?.trim() || authSecret();
  return Buffer.from(hkdfSync("sha256", material, "lexia-totp-salt", "lexia/totp-secret/v1", 32));
}

export function encryptTotpSecret(secretBase32: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secretBase32, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [ENCRYPTION_VERSION, iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(
    ":",
  );
}

/** Devuelve null si el formato no es válido o la clave no corresponde (el dato fue alterado o cambió la clave). */
export function decryptTotpSecret(payload: string | null | undefined) {
  if (!payload) return null;
  const [version, ivRaw, tagRaw, dataRaw] = payload.split(":");
  if (version !== ENCRYPTION_VERSION || !ivRaw || !tagRaw || !dataRaw) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivRaw, "base64url"));
    decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(dataRaw, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// ─── Códigos de recuperación ───────────────────────────────────────────────

/** Sin 0/O, 1/I/L para evitar confusiones al copiarlos a mano. */
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Formato XXXXX-XXXXX (≈49 bits de entropía cada uno). */
export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT) {
  return Array.from({ length: count }, () => {
    let raw = "";
    for (let i = 0; i < 10; i += 1) raw += RECOVERY_ALPHABET[randomInt(RECOVERY_ALPHABET.length)];
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}

export function normalizeRecoveryCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function looksLikeRecoveryCode(value: string) {
  const normalized = normalizeRecoveryCode(value);
  return normalized.length === 10 && [...normalized].every((char) => RECOVERY_ALPHABET.includes(char));
}

/** En la base solo queda el HMAC (con AUTH_SECRET) del código normalizado. */
export function hashRecoveryCode(value: string) {
  return createHmac("sha256", authSecret()).update(`lexia-recovery:${normalizeRecoveryCode(value)}`).digest("hex");
}
