import { randomBytes, scrypt as scryptCallback, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;

export const MAX_PASSWORD_LENGTH = 256;

function scryptAsync(password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export function hashPassword(password: string) {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`);
  }
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function hashPasswordAsync(password: string) {
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(`La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`);
  }
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${hash.toString("hex")}`;
}

function parseStoredHash(stored: string) {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4], "hex");
  const expected = Buffer.from(parts[5], "hex");
  if (!n || !r || !p || salt.length === 0 || expected.length === 0) return null;
  return { n, r, p, salt, expected };
}

export function verifyPassword(password: string, stored: string) {
  if (password.length > MAX_PASSWORD_LENGTH) return false;
  const parsed = parseStoredHash(stored);
  if (!parsed) return false;
  const actual = scryptSync(password, parsed.salt, parsed.expected.length, {
    N: parsed.n,
    r: parsed.r,
    p: parsed.p,
  });
  if (actual.length !== parsed.expected.length) return false;
  return timingSafeEqual(actual, parsed.expected);
}

export async function verifyPasswordAsync(password: string, stored: string) {
  if (password.length > MAX_PASSWORD_LENGTH) return false;
  const parsed = parseStoredHash(stored);
  if (!parsed) return false;
  const actual = await scryptAsync(password, parsed.salt, parsed.expected.length, {
    N: parsed.n,
    r: parsed.r,
    p: parsed.p,
  });
  if (actual.length !== parsed.expected.length) return false;
  return timingSafeEqual(actual, parsed.expected);
}

/** Hash señuelo para igualar tiempos de verificación cuando el usuario no existe o está inactivo. */
export const DUMMY_PASSWORD_HASH = hashPassword("lexia-dummy-timing-guard-2026!");
