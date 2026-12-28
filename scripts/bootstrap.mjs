/**
 * Crea el estudio y su administrador inicial a partir de variables de entorno.
 *
 *   ADMIN_EMAIL=admin@estudio.pe ADMIN_PASSWORD='...' FIRM_NAME='Mi Estudio' npm run db:bootstrap
 *
 * Variables: DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, FIRM_NAME (obligatorias);
 * ADMIN_NAME y FIRM_ID (opcionales).
 *
 * Es idempotente: si el correo del administrador ya existe no modifica nada
 * (ni la contraseña) y termina sin error. No crea cuentas de demostración.
 */
import { randomBytes, scryptSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const MIN_PASSWORD_LENGTH = 10;
const DEMO_FIRM_ID = "firm-vargas";

/** Mismo formato y parámetros que src/lib/auth/password.ts. */
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** Valida las variables y devuelve la configuración o una lista de errores en español. */
export function readBootstrapConfig(env) {
  const errors = [];
  const databaseUrl = env.DATABASE_URL?.trim() ?? "";
  const email = env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
  const password = env.ADMIN_PASSWORD ?? "";
  const firmName = env.FIRM_NAME?.trim() ?? "";
  const adminName = env.ADMIN_NAME?.trim() || "Administrador";
  if (!databaseUrl) errors.push("Falta DATABASE_URL.");
  if (!email) errors.push("Falta ADMIN_EMAIL.");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("ADMIN_EMAIL no es un correo válido.");
  if (!password) errors.push("Falta ADMIN_PASSWORD.");
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`ADMIN_PASSWORD debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  } else if (password === "LexiaDemo2026!") {
    errors.push("ADMIN_PASSWORD no puede ser la contraseña pública de demostración.");
  }
  if (!firmName) errors.push("Falta FIRM_NAME.");
  const firmId = env.FIRM_ID?.trim() || (firmName ? `firm-${slugify(firmName) || "principal"}` : "");
  if (firmId && !/^[a-z0-9-]{3,60}$/.test(firmId)) errors.push("FIRM_ID solo admite minúsculas, números y guiones (3 a 60).");
  return { errors, config: { databaseUrl, email, password, firmName, adminName, firmId } };
}

function agentId(firmId, key) {
  return firmId === DEMO_FIRM_ID ? `agt-${key}` : `agt-${key}-${firmId}`;
}

async function main() {
  const { errors, config } = readBootstrapConfig(process.env);
  if (errors.length) {
    console.error(`No se pudo ejecutar el bootstrap:\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }

  const ssl =
    process.env.DATABASE_SSL?.trim().toLowerCase() === "true"
      ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" }
      : undefined;
  const client = new pg.Client({ connectionString: config.databaseUrl, ssl });
  await client.connect();
  try {
    await client.query("BEGIN");
    // Serializa bootstraps simultáneos.
    await client.query("SELECT pg_advisory_xact_lock(7314001)");

    const existing = await client.query("SELECT id, firm_id, role FROM users WHERE lower(email) = lower($1)", [config.email]);
    if (existing.rows[0]) {
      await client.query("ROLLBACK");
      const user = existing.rows[0];
      console.log(
        `El usuario ${config.email} ya existe (rol ${user.role}, estudio ${user.firm_id}). No se modificó nada.\n` +
          "Para cambiar la contraseña, inicie sesión y use «Cambiar contraseña».",
      );
      return;
    }

    await client.query(`INSERT INTO firms (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`, [
      config.firmId,
      config.firmName,
    ]);

    const userId = `usr-${randomBytes(6).toString("hex")}`;
    await client.query(
      `INSERT INTO users (id, firm_id, email, name, role, password_hash) VALUES ($1, $2, $3, $4, 'admin', $5)`,
      [userId, config.firmId, config.email, config.adminName, hashPassword(config.password)],
    );

    const definitions = JSON.parse(
      await readFile(path.join(root, "src", "lib", "agents", "default-agents.json"), "utf8"),
    );
    for (const def of definitions) {
      await client.query(
        `INSERT INTO agents (
           id, firm_id, slug, name, role, mission, instructions, allowed_tools, triggers,
           autonomy, run_daily, daily_limit, model_tier, enabled
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, 'propose', $10, $11, $12, TRUE)
         ON CONFLICT DO NOTHING`,
        [
          agentId(config.firmId, def.key),
          config.firmId,
          def.slug,
          def.name,
          def.role,
          def.mission,
          def.instructions,
          JSON.stringify(def.allowedTools),
          JSON.stringify(def.triggers),
          def.runDaily,
          def.dailyLimit,
          def.modelTier,
        ],
      );
    }

    await client.query("COMMIT");
    console.log(`Listo: estudio «${config.firmName}» (${config.firmId}) y administrador ${config.email}.`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
