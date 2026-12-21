"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthProvider";
import { todayIso } from "@/lib/dates";
import { countdown, deadlineStatus, statusLabel } from "@/lib/modules/deadlines";
import { entryAmount, formatMoney } from "@/lib/modules/timesheet";
import { useOps } from "@/lib/store/ops";
import { useWorkspace } from "@/lib/store/workspace";

export function DashboardView() {
  const { session } = useAuth();
  const { matters } = useWorkspace();
  const { deadlines, entries, contradictions } = useOps();
  const today = "2026-12-21";
  const open = deadlines.filter((item) => !item.done);
  const critical = open.filter((item) => deadlineStatus(item, today) === "critico");
  const weekMinutes = entries
    .filter((entry) => entry.date >= "2026-12-15")
    .reduce((sum, entry) => sum + entry.minutes, 0);
  const weekAmount = entries
    .filter((entry) => entry.date >= "2026-12-15" && entry.currency === "PEN")
    .reduce((sum, entry) => sum + entryAmount(entry), 0);

  return (
    <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Resumen del estudio</p>
      <h1 className="mt-2 font-serif text-4xl tracking-tight">Buenos días, {session?.name.split(" ")[0]}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
        {session?.roleLabel} · {session?.firm}. Hoy {todayIso() === today ? "21 de diciembre de 2026" : today}.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Asuntos activos", String(matters.length)],
          ["Plazos críticos", String(critical.length)],
          ["Horas de la semana", `${(weekMinutes / 60).toFixed(1)} h`],
          ["Monto estimado", formatMoney(weekAmount, "PEN")],
        ].map(([label, value]) => (
          <article key={label} className="rounded-lg border border-border bg-card px-4 py-4">
            <p className="text-xs text-ink-2">{label}</p>
            <p className="mt-2 font-serif text-3xl tabular-nums">{value}</p>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-medium">Plazos que requieren atención</h2>
            <Link href="/plazos" className="text-xs text-primary-text">
              Ver radar
            </Link>
          </div>
          <ul>
            {open.slice(0, 5).map((item) => {
              const status = deadlineStatus(item, today);
              const left = countdown(item, today);
              return (
                <li key={item.id} className="flex items-start justify-between gap-3 border-b border-border px-4 py-3 last:border-0">
                  <div>
                    <p className="text-sm">{item.title}</p>
                    <p className="cite mt-1 text-tinta">{item.source}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={
                        status === "critico"
                          ? "badge-risk badge-risk-high"
                          : status === "proximo"
                            ? "badge-risk badge-risk-medium"
                            : "badge-risk badge-risk-low"
                      }
                    >
                      {statusLabel[status]}
                    </span>
                    <p className="mt-1 text-xs tabular-nums text-ink-2">
                      {left.business} d. hábiles
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="text-sm font-medium">Contradicciones abiertas</h2>
          <ul className="mt-3 space-y-3">
            {contradictions.map((item) => (
              <li key={item.id}>
                <p className="text-sm font-medium">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-ink-2">{item.detail}</p>
              </li>
            ))}
          </ul>
          <Link href="/cronologia" className="mt-4 inline-block text-xs text-primary-text">
            Abrir cronología
          </Link>
        </section>
      </div>
    </div>
  );
}
