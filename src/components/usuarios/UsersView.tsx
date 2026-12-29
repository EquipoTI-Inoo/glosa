"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { Page, PageHeader } from "@/components/ui/PageHeader";
import { useAuth } from "@/lib/auth/AuthProvider";
import { MIN_PASSWORD_LENGTH, ROLE_LABELS, canCreateUsers, type RoleId } from "@/lib/auth/session";
import { compactErrors, emailError, hasErrors, minLength, requiredText, type FieldErrors } from "@/lib/forms/validate";

type ManagedUser = {
  id: string;
  email: string;
  name: string;
  role: RoleId;
  roleLabel: string;
  active: boolean;
  createdAt: string | null;
};

const ROLES: RoleId[] = ["admin", "socio", "abogado", "practicante"];

export function UsersView() {
  const { session } = useAuth();
  const isAdmin = session ? canCreateUsers(session.role) : false;
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleId>("abogado");
  const [formErrors, setFormErrors] = useState<FieldErrors<"name" | "email" | "password">>({});
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/users", { credentials: "include" });
      const data = (await response.json().catch(() => ({}))) as { users?: ManagedUser[]; error?: string };
      if (!response.ok) {
        setError(data.error || "No se pudieron cargar los usuarios del estudio.");
        return;
      }
      setUsers(data.users ?? []);
      setError(null);
    } catch {
      setError("No hay conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    // Diferimos la carga a una microtarea: el setState ocurre en el callback asíncrono, no en el cuerpo del efecto.
    const handle = window.setTimeout(() => void loadUsers(), 0);
    return () => window.clearTimeout(handle);
  }, [isAdmin, loadUsers]);

  async function onCreateUser(event: FormEvent) {
    event.preventDefault();
    const errs = compactErrors<"name" | "email" | "password">({
      name: requiredText(name, "Ingresa el nombre completo."),
      email: emailError(email, true),
      password: minLength(password, MIN_PASSWORD_LENGTH),
    });
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setBusyId("create");
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password, role }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "No se pudo crear el usuario.");
        return;
      }
      setName("");
      setEmail("");
      setPassword("");
      setRole("abogado");
      setCreating(false);
      setNotice("Usuario registrado en el estudio.");
      await loadUsers();
    } catch {
      setError("No hay conexión con el servidor.");
    } finally {
      setBusyId(null);
    }
  }

  async function patchUser(userId: string, body: Record<string, unknown>, okMessage: string) {
    setBusyId(userId);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as { user?: ManagedUser; error?: string };
      if (!response.ok || !data.user) {
        setError(data.error || "No se pudo actualizar el usuario.");
        return false;
      }
      setUsers((prev) => prev.map((u) => (u.id === userId ? data.user! : u)));
      setNotice(okMessage);
      return true;
    } catch {
      setError("No hay conexión con el servidor.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  if (!isAdmin) {
    return (
      <Page>
        <div className="rounded-[12px] border border-border bg-card p-6">
          <h1 className="text-lg font-medium">Acceso restringido</h1>
          <p className="mt-2 text-sm text-ink-2">Solo un administrador del estudio puede gestionar usuarios y permisos.</p>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Equipo y accesos"
        description={`Miembros y roles de ${session?.firm ?? "tu estudio"}.`}
        help="Al desactivar una cuenta o cambiar su clave se cierran sus sesiones activas y sus tokens de la extensión de Chrome."
        actions={
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          >
            <UserPlus size={15} aria-hidden="true" />
            Nuevo usuario
          </button>
        }
      />

      {error && <p className="mt-3 text-sm text-alto">{error}</p>}
      {notice && <p className="mt-3 text-sm text-bajo">{notice}</p>}

      {creating && (
        <form
          noValidate
          onSubmit={(e) => void onCreateUser(e)}
          className="mt-4 grid gap-3 rounded-[12px] border border-border bg-card p-4 md:grid-cols-2"
        >
          <h2 className="text-sm font-medium md:col-span-2">Registrar miembro del estudio</h2>
          <label className="text-sm">
            Nombre completo *
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(formErrors.name) || undefined}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
            {formErrors.name && <span className="mt-1 block text-xs text-alto">{formErrors.name}</span>}
          </label>
          <label className="text-sm">
            Correo corporativo *
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(formErrors.email) || undefined}
              placeholder="nombre@estudio.pe"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
            {formErrors.email && <span className="mt-1 block text-xs text-alto">{formErrors.email}</span>}
          </label>
          <label className="text-sm">
            Rol
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleId)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Contraseña inicial (mín. {MIN_PASSWORD_LENGTH} caracteres) *
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(formErrors.password) || undefined}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
            {formErrors.password && <span className="mt-1 block text-xs text-alto">{formErrors.password}</span>}
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              disabled={busyId === "create"}
              className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-60"
            >
              {busyId === "create" ? "Registrando…" : "Crear cuenta"}
            </button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-md border border-border px-3 py-2 text-sm">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 overflow-x-auto rounded-[12px] border border-border bg-card">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-border text-xs text-ink-2">
            <tr>
              <th className="px-4 py-2.5 font-medium">Nombre</th>
              <th className="px-4 py-2.5 font-medium">Correo</th>
              <th className="px-4 py-2.5 font-medium">Rol</th>
              <th className="px-4 py-2.5 font-medium">Estado</th>
              <th className="px-4 py-2.5 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-2">
                  Cargando usuarios…
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-ink-2">
                  No hay usuarios registrados.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isSelf = user.id === session?.id;
                return (
                  <tr key={user.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">
                      {user.name}
                      {isSelf && <span className="ml-2 text-xs text-ink-3">(tú)</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-2">{user.email}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Rol de ${user.name}`}
                        value={user.role}
                        disabled={isSelf || busyId === user.id}
                        onChange={(e) =>
                          void patchUser(user.id, { role: e.target.value as RoleId }, `Rol actualizado para ${user.name}.`)
                        }
                        className="rounded border border-border bg-surface px-2 py-1 text-xs disabled:opacity-60"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={user.active ? "badge-risk badge-risk-low" : "badge-risk badge-risk-high"}>
                        {user.active ? "Activo" : "Desactivado"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            className={user.active ? "text-alto hover:underline" : "text-primary-text hover:underline"}
                            onClick={() =>
                              void patchUser(
                                user.id,
                                { active: !user.active },
                                user.active
                                  ? `Cuenta de ${user.name} desactivada y sesiones cerradas.`
                                  : `Cuenta de ${user.name} reactivada.`,
                              )
                            }
                          >
                            {user.active ? "Desactivar" : "Reactivar"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="text-primary-text hover:underline"
                          onClick={() => {
                            setResetTarget(resetTarget === user.id ? null : user.id);
                            setResetPasswordValue("");
                          }}
                        >
                          Restablecer clave
                        </button>
                      </div>
                      {resetTarget === user.id && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="password"
                            placeholder={`Nueva clave (mín. ${MIN_PASSWORD_LENGTH})`}
                            value={resetPasswordValue}
                            onChange={(e) => setResetPasswordValue(e.target.value)}
                            className="rounded border border-border bg-surface px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyId === user.id || resetPasswordValue.length < MIN_PASSWORD_LENGTH}
                            className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground disabled:opacity-50"
                            onClick={async () => {
                              const ok = await patchUser(
                                user.id,
                                { password: resetPasswordValue },
                                `Contraseña restablecida para ${user.name}.`,
                              );
                              if (ok) {
                                setResetTarget(null);
                                setResetPasswordValue("");
                              }
                            }}
                          >
                            Guardar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
