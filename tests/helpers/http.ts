import { createLoginSession } from "../../src/lib/auth/server";
import { SESSION_COOKIE, type RoleId } from "../../src/lib/auth/session";
import { hashPassword } from "../../src/lib/auth/password";
import { memoryStore } from "../../src/lib/db/memory";

/**
 * Tarro de cookies compartido con el mock de `next/headers` que declara cada
 * archivo de test:
 *
 *   const jar = vi.hoisted(() => new Map<string, string>());
 *   vi.mock("next/headers", () => cookieModule(jar));
 */
export function cookieModule(jar: Map<string, string>) {
  return {
    cookies: async () => ({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
      set: (name: string, value: string) => {
        jar.set(name, value);
      },
    }),
    headers: async () => new Headers(),
  };
}

/** Inicia sesión real (sesión guardada en el almacén) y deja la cookie en el tarro. */
export async function loginAs(jar: Map<string, string>, userId: string) {
  const user = await memoryStore.findUserById(userId);
  if (!user) throw new Error(`Usuario ${userId} no existe en el almacén de prueba`);
  const { token } = await createLoginSession(user);
  jar.set(SESSION_COOKIE, token);
  return token;
}

export function logoutJar(jar: Map<string, string>) {
  jar.delete(SESSION_COOKIE);
}

export function jsonRequest(url: string, method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${url}`, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Contexto de ruta dinámica de Next (`ctx.params`). */
export function routeCtx<T extends Record<string, string>>(params: T) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { params: Promise.resolve(params) } as any;
}

/** Crea un segundo estudio con un socio, un abogado, un cliente y un caso. */
export async function seedSecondFirm() {
  const firmId = "firm-otro";
  await memoryStore.createFirm({ id: firmId, name: "Otro Estudio" });
  const passwordHash = hashPassword("ClaveSegura2026!");
  const people: Array<{ id: string; email: string; role: RoleId }> = [
    { id: "usr-otro-socio", email: "socio@otro.pe", role: "socio" },
    { id: "usr-otro-abogado", email: "abogado@otro.pe", role: "abogado" },
  ];
  for (const person of people) {
    await memoryStore.createUser({ ...person, firmId, name: person.email, passwordHash });
  }
  await memoryStore.upsertClient(firmId, {
    id: "cli-otro",
    name: "Cliente del Otro Estudio",
    taxId: "20999999999",
    kind: "Persona Jurídica",
    contact: "",
    email: "",
    phone: "",
    notes: "",
    updatedAt: "2026-12-27",
  });
  await memoryStore.upsertCase(firmId, {
    id: "mat-otro",
    code: "EXP-OTRO-1",
    title: "Caso del otro estudio",
    tag: "Caso ajeno",
    clientId: "cli-otro",
    client: "Cliente del Otro Estudio",
    counterparty: "",
    representedParty: "Demandante",
    area: "Civil",
    forum: "",
    status: "activo",
    lawyer: "",
    description: "",
    notes: "",
    updatedAt: "2026-12-27",
  });
  return firmId;
}
