"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarClock, ChevronRight, CircleAlert, ClipboardCheck, Users2 } from "lucide-react";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { brand } from "@/lib/brand";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useOps } from "@/lib/store/ops";
import { caseTag } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { buildAgendaEvents } from "@/lib/modules/agenda";
import { shortDate } from "@/lib/modules/calendar";
import { sentence } from "@/lib/text";
import { daysBetween, limaToday, LIMA_TIME_ZONE } from "@/lib/time";
import type { Matter } from "@/lib/types";

const QUICK_LINKS = [
  { href: "/revisor", label: "Revisar contrato" },
  { href: "/jurisprudencia", label: "Buscar jurisprudencia" },
  { href: "/casos", label: "Abrir un caso" },
];

const RECENT_LIMIT = 5;
const DEADLINE_LIMIT = 5;
/** Un plazo pendiente entra en «Para atender hoy» si vence en 3 días o menos. */
const URGENT_DAYS = 3;

function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: LIMA_TIME_ZONE }).format(now),
  );
  return hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
}

function longToday(now: Date) {
  const text = now.toLocaleDateString("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: LIMA_TIME_ZONE,
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

function whenLabel(days: number, iso: string) {
  if (days < 0) return `Venció el ${shortDate(iso)}`;
  if (days === 0) return "Vence hoy";
  if (days === 1) return "Vence mañana";
  return `En ${days} días · ${shortDate(iso)}`;
}

/** Los más recientes por updatedAt; si no hay fechas, primero los activos. */
function recentMatters(matters: Matter[]) {
  const statusRank: Record<Matter["status"], number> = { activo: 0, "en espera": 1, cerrado: 2 };
  return [...matters]
    .sort((a, b) => {
      const byDate = (b.updatedAt || "").localeCompare(a.updatedAt || "");
      return byDate !== 0 ? byDate : statusRank[a.status] - statusRank[b.status];
    })
    .slice(0, RECENT_LIMIT);
}

export function DashboardView() {
  const router = useRouter();
  const { session } = useAuth();
  const { matters, activeMatter, setActiveMatterId, conversations } = useWorkspace();
  const { deadlines, milestones, customEvents } = useOps();
  const [now] = useState(() => new Date());
  const [today] = useState(() => limaToday());
  const [pendingProposals, setPendingProposals] = useState(0);

  useEffect(() => {
    let alive = true;
    void fetch("/api/agents/proposals?status=pending", { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { proposals?: unknown[] };
        if (alive) setPendingProposals(data.proposals?.length ?? 0);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const matterById = useMemo(() => new Map(matters.map((m) => [m.id, m])), [matters]);
  const recent = useMemo(() => recentMatters(matters), [matters]);

  const open = deadlines.filter((d) => !d.done);
  const overdue = open.filter((d) => d.dueDate < today);
  const upcoming = open
    .filter((d) => d.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const urgent = upcoming.filter((d) => daysBetween(today, d.dueDate) <= URGENT_DAYS);
  const nextDeadlines = upcoming.slice(0, DEADLINE_LIMIT);
  const todayEvents = buildAgendaEvents([], milestones, customEvents).filter(
    (event) => event.date === today && !event.done,
  );

  // Lista de «Para atender hoy»: solo lo que pide acción; no se dibuja si está vacía.
  const attention = [
    overdue.length > 0 && {
      key: "vencidos",
      href: "/plazos",
      icon: CircleAlert,
      tone: "text-alto",
      text: `${overdue.length} ${plural(overdue.length, "plazo vencido sin marcar como cumplido", "plazos vencidos sin marcar como cumplidos")}`,
    },
    urgent.length > 0 && {
      key: "urgentes",
      href: "/plazos",
      icon: CalendarClock,
      tone: "text-medio",
      text: `${urgent.length} ${plural(urgent.length, "plazo vence", "plazos vencen")} en los próximos ${URGENT_DAYS} días`,
    },
    todayEvents.length > 0 && {
      key: "agenda",
      href: "/agenda",
      icon: ClipboardCheck,
      tone: "text-ink-2",
      text: `${todayEvents.length} ${plural(todayEvents.length, "evento hoy en la agenda", "eventos hoy en la agenda")}`,
    },
    pendingProposals > 0 && {
      key: "propuestas",
      href: "/equipo-ia",
      icon: Users2,
      tone: "text-primary-text",
      text: `${pendingProposals} ${plural(pendingProposals, "propuesta del Equipo IA espera", "propuestas del Equipo IA esperan")} tu decisión`,
    },
  ].filter(Boolean) as { key: string; href: string; icon: typeof CircleAlert; tone: string; text: string }[];

  const firstName = session?.name?.trim().split(/\s+/)[0];
  const urgentCount = overdue.length + urgent.length;
  const name = firstName ? `, ${firstName}` : "";
  const headline =
    urgentCount > 0
      ? `${urgentCount} ${plural(urgentCount, "plazo pide", "plazos piden")} tu atención${name}`
      : pendingProposals > 0
        ? `${pendingProposals} ${plural(pendingProposals, "propuesta espera", "propuestas esperan")} tu decisión${name}`
        : `Tu estudio está al día${name}`;
  const brief =
    overdue.length > 0
      ? "Empieza por los vencidos: márcalos como cumplidos o revisa el expediente. Alexia puede ayudarte desde el botón junto al buscador."
      : "Redacta, revisa un contrato o pregúntale a Alexia desde el botón junto al buscador.";

  return (
    <div className="min-h-full">
      <section className="home-hero px-4 pb-14 pt-12 lg:px-10 lg:pb-20 lg:pt-20">
        <div className="mx-auto max-w-[1160px]">
          <p className="text-[14px] text-ink-2">
            {greeting(now)}. {longToday(now)}.
          </p>
          <h1 className="app-serif home-title mt-3 max-w-[17ch] text-ink">{headline}</h1>
          <p className="mt-4 max-w-[56ch] text-[16px] leading-6 text-ink-2">{brief}</p>
          <nav aria-label="Accesos principales" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className="inline-flex">
              <Link
                href="/redactor"
                className="inline-flex h-10 items-center rounded-l-full bg-primary pl-5 pr-4 text-[14px] font-medium text-primary-fg transition hover:bg-[var(--primary-hover)]"
              >
                Redactar escrito
              </Link>
              <ActionMenu
                label="Más acciones"
                icon={null}
                align="start"
                items={QUICK_LINKS.map((item) => ({ id: item.href, name: item.label }))}
                onSelect={(href) => router.push(href)}
                buttonClassName="home-split h-10 w-11 justify-center rounded-l-none rounded-r-full"
              />
            </span>
            <Link href="/plazos" className="inline-flex h-10 items-center gap-2 text-[14px] text-ink hover:underline">
              Ver plazos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </section>

      <div className="lx-page mx-auto w-full max-w-[1208px] space-y-4">
      {attention.length > 0 && (
        <section className="v6-card overflow-hidden" aria-labelledby="atender-hoy">
          <h2 id="atender-hoy" className="border-b border-border px-6 py-3 text-[16px] font-medium text-ink">
            Para atender hoy
          </h2>
          <ul className="divide-y divide-border">
            {attention.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <Link href={item.href} className="flex min-h-12 items-center gap-3 px-5 py-2.5 text-[14px] text-ink transition hover:bg-surface-2/60">
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 ${item.tone}`} />
                    <span className="min-w-0 flex-1">{item.text}</span>
                    <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="lx-dock-stack grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="v6-card min-w-0 overflow-hidden" aria-labelledby="expedientes-recientes">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 id="expedientes-recientes" className="text-[16px] font-medium text-ink">
              Expedientes recientes
            </h2>
            <Link href="/casos" className="text-[13px] font-medium text-primary-text hover:underline">
              Ver casos
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-ink-2">Aún no hay casos. Crea el primero desde Casos.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((matter) => {
                const current = matter.id === activeMatter.id;
                return (
                  <li key={matter.id}>
                    <Link
                      href={`/casos/${matter.id}`}
                      onClick={() => setActiveMatterId(matter.id)}
                      aria-current={current ? "true" : undefined}
                      className="flex min-w-0 items-center gap-3 px-5 py-3 transition hover:bg-surface-2/60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium text-ink">{caseTag(matter)}</span>
                        <span className="block truncate text-[13px] text-ink-3">
                          {[matter.client || "Sin cliente", matter.area].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className={`shrink-0 text-[13px] ${matter.status === "en espera" ? "text-medio" : "text-ink-3"}`}>
                        {sentence(matter.status)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="v6-card min-w-0 overflow-hidden" aria-labelledby="proximos-plazos">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 id="proximos-plazos" className="text-[16px] font-medium text-ink">
              Próximos plazos
            </h2>
            <Link href="/plazos" className="text-[13px] font-medium text-primary-text hover:underline">
              Ver radar
            </Link>
          </div>
          {nextDeadlines.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-ink-2">No hay plazos pendientes por delante.</p>
          ) : (
            <ul className="divide-y divide-border">
              {nextDeadlines.map((item) => {
                const days = daysBetween(today, item.dueDate);
                const matter = matterById.get(item.matterId);
                return (
                  <li key={item.id} className="px-5 py-3">
                    <p className="text-[14px] font-medium text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[13px] text-ink-3">
                      <span className={days <= URGENT_DAYS ? "font-medium text-medio" : undefined}>{whenLabel(days, item.dueDate)}</span>
                      {matter ? ` · ${caseTag(matter)}` : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[12px] text-ink-3">
        {conversations[0] ? (
          <Link href="/chat" className="min-w-0 truncate hover:text-ink hover:underline">
            Última conversación: {conversations[0].title}
          </Link>
        ) : (
          <span />
        )}
        <p>{brand.disclaimer.split(". ")[0]}. La decisión final es del abogado.</p>
      </footer>
      </div>
    </div>
  );
}
