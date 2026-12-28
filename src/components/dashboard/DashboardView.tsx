"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookMarked,
  CalendarDays,
  FileSearch,
  Wrench,
} from "lucide-react";
import { AlexiaMark } from "@/components/brand/Logo";
import { brand } from "@/lib/brand";
import { useOps } from "@/lib/store/ops";
import { CaseIdentity } from "@/components/cases/CaseIdentity";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { shortDate } from "@/lib/modules/calendar";
import { sentence } from "@/lib/text";
import { limaToday } from "@/lib/time";

export function DashboardView() {
  const router = useRouter();
  const { matters, activeMatter, setActiveMatterId, conversations } = useWorkspace();
  const { deadlines } = useOps();
  const [prompt, setPrompt] = useState("");

  const [today] = useState(() => limaToday());
  // Solo plazos pendientes desde hoy (America/Lima); si no hay, se muestran los más recientes.
  const sorted = [...deadlines].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const pending = sorted.filter((item) => !item.done && item.dueDate >= today);
  const upcomingDeadlines = (pending.length ? pending : sorted).slice(0, 3);

  function askAlexia(event: FormEvent) {
    event.preventDefault();
    const q = prompt.trim();
    if (q) {
      router.push(`/chat?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/chat");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-5 px-4 py-5 lg:px-8 lg:py-6">
      {/* Hero banner — v6 AGG warm sunset city rounded 22px */}
      <section className="relative overflow-hidden rounded-[22px] bg-[#120E1B] p-6 text-white sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/fotos/hero-ciudad-atardecer.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, rgba(18,14,27,0.88) 0%, rgba(27,22,38,0.68) 55%, rgba(37,28,51,0.52) 100%)",
          }}
        />

        <div className="relative z-10 max-w-[780px]">
          <h1 className="font-display text-[28px] font-extrabold leading-[1.08] tracking-[-0.035em] text-white sm:text-[38px]">
            ¿Qué expediente quieres <span className="v6-grad">revisar hoy?</span>
          </h1>

          {/* Ask Alexia rounded dark glass bar */}
          <form
            onSubmit={askAlexia}
            className="mt-5 flex flex-col gap-2 rounded-[16px] border border-white/15 bg-[#120E1B]/70 p-2 backdrop-blur-md sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1">
              <AlexiaMark size="sm" />
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`Pregunta a Alexia sobre ${casePrimaryLabel(activeMatter)} o cualquier normativa…`}
                aria-label="Pregunta a Alexia"
                className="w-full min-w-0 bg-transparent text-[14px] text-white placeholder:text-white/55 outline-none"
              />
            </div>
            <button type="submit" className="v6-btn-white shrink-0 !py-2.5 !pl-4 !pr-2.5">
              <span>Preguntar</span>
              <span
                className="inline-grid h-7 w-7 place-items-center rounded-[8px] text-[#1B1626]"
                style={{ background: "linear-gradient(100deg, #FFC49A 0%, #F49AB6 48%, #B98AF0 100%)" }}
              >
                <ArrowUpRight size={14} />
              </span>
            </button>
          </form>

          {/* 3 quick action glass pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/revisor"
              className="rounded-[12px] border border-white/18 bg-white/[0.08] px-3.5 py-2 text-[13px] font-medium text-white/95 backdrop-blur-sm transition hover:bg-white/[0.15]"
            >
              Revisar contrato
            </Link>
            <Link
              href="/jurisprudencia"
              className="rounded-[12px] border border-white/18 bg-white/[0.08] px-3.5 py-2 text-[13px] font-medium text-white/95 backdrop-blur-sm transition hover:bg-white/[0.15]"
            >
              Buscar jurisprudencia
            </Link>
            <Link
              href={`/casos/${activeMatter.id}`}
              className="rounded-[12px] border border-white/18 bg-white/[0.08] px-3.5 py-2 text-[13px] font-medium text-white/95 backdrop-blur-sm transition hover:bg-white/[0.15]"
            >
              Continuar con {casePrimaryLabel(activeMatter)}
            </Link>
          </div>
        </div>
      </section>

      {/* Main 2-column grid: Expedientes recientes + Próximos hitos */}
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1fr]">
        {/* Expedientes recientes */}
        <section className="v6-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="font-display text-[17px] font-bold text-ink">Expedientes recientes</h2>
            <Link
              href="/casos"
              className="inline-flex items-center gap-1 font-display text-[13px] font-bold text-primary-text transition hover:underline"
            >
              Ver casos <ArrowRight size={13} />
            </Link>
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-border text-[12px] font-semibold text-ink-3">
                  <th className="px-4 py-3">Caso</th>
                  <th className="hidden px-3 py-3 md:table-cell">Materia</th>
                  <th className="px-4 py-3 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {matters.map((matter) => {
                  const isCurrent = matter.id === activeMatter.id;
                  const badgeStyle =
                    matter.status === "en espera"
                      ? "bg-[#FDF0E6] text-[#9A5B13]"
                      : matter.status === "activo"
                        ? "bg-[#F1ECF4] text-[#5B2BC4]"
                        : "bg-surface-2 text-ink-3";
                  const dotStyle =
                    matter.status === "en espera"
                      ? "bg-[#D97A36]"
                      : matter.status === "activo"
                        ? "bg-[#6D3BE6]"
                        : "bg-ink-3";
                  return (
                    <tr
                      key={matter.id}
                      onClick={() => setActiveMatterId(matter.id)}
                      className={
                        isCurrent
                          ? "cursor-pointer bg-primary-subtle/40 transition hover:bg-primary-subtle/70"
                          : "cursor-pointer transition hover:bg-surface-2/50"
                      }
                    >
                      <td className="px-4 py-3.5 align-top">
                        <Link href={`/casos/${matter.id}`} className="hover:underline">
                          <CaseIdentity matter={matter} compact />
                        </Link>
                      </td>
                      <td className="hidden px-3 py-3.5 align-top text-ink-2 md:table-cell">
                        {matter.area}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                        <span className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold ${badgeStyle}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
                          {sentence(matter.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-border md:hidden">
            {matters.map((matter) => (
              <li key={matter.id} className="min-w-0 px-4 py-3">
                <Link href={"/casos/" + matter.id} className="block min-w-0 break-words hover:underline" onClick={() => setActiveMatterId(matter.id)}>
                  <CaseIdentity matter={matter} compact />
                </Link>
                <p className="mt-1 text-xs text-ink-2">{matter.area}</p>
                <p className="mt-1 text-xs font-semibold">{sentence(matter.status)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Próximos hitos */}
        <section className="v6-card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="font-display text-[17px] font-bold text-ink">Próximos hitos</h2>
            <Link href="/agenda" className="text-[12.5px] font-medium text-ink-3 hover:text-ink">
              Ver agenda →
            </Link>
          </div>
          <div className="space-y-3 p-5">
            {upcomingDeadlines.map((item) => {
              const high = item.kind === "procesal" && !item.done;
              return (
                <div
                  key={item.id}
                  className={`rounded-[12px] border-l-[3px] bg-background/60 px-4 py-3 ${high ? "border-l-[#F49AB6]" : "border-l-[#B98AF0]"}`}
                >
                  <p className="font-display text-[12px] font-semibold text-primary-text">
                    {high ? "Prioridad alta" : "Seguimiento"} · {shortDate(item.dueDate)}
                  </p>
                  <p className="mt-1 font-display text-[14px] font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] text-ink-2">
                    {item.materia} · {item.source}
                  </p>
                </div>
              );
            })}
            {conversations[0] && (
              <div className="rounded-[12px] border border-border px-4 py-3">
                <p className="text-[12px] font-medium text-ink-3">Última conversación con Alexia</p>
                <Link
                  href="/chat"
                  className="mt-1 block font-display text-[13.5px] font-bold text-ink hover:text-primary-text"
                >
                  {conversations[0].title}
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Módulos especializados (Tirant features) */}
      <section className="v6-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-display text-[17px] font-bold text-ink">Módulos</h2>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { href: "/asistente-documental", label: "Asistente documental", desc: "Resumen, extracción y comparador", icon: FileSearch },
            { href: "/biblioteca", label: "Biblioteca virtual", desc: "Obras, compendios y citas", icon: BookMarked },
            { href: "/analytics", label: "Analytics", desc: "Tendencias y órganos", icon: BarChart3 },
            { href: "/herramientas", label: "Herramientas", desc: "Diccionario, UIT y traductor", icon: Wrench },
            { href: "/agenda", label: "Agenda", desc: "Calendario y exportación .ics", icon: CalendarDays },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group flex flex-col justify-between rounded-[14px] border border-border bg-background/50 p-4 transition hover:border-[#6D3BE6]/35 hover:bg-primary-subtle/50"
              >
                <div className="flex items-center justify-between text-primary-text">
                  <Icon size={17} />
                  <ArrowUpRight size={14} className="opacity-55 transition group-hover:opacity-100" />
                </div>
                <div className="mt-3">
                  <p className="font-display text-[13.5px] font-bold text-ink">{mod.label}</p>
                  <p className="mt-0.5 text-[12px] text-ink-3">{mod.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <p className="text-[12px] text-ink-3">{brand.disclaimer}</p>
    </div>
  );
}
