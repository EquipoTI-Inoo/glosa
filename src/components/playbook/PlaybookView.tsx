"use client";

import { useState } from "react";
import type { PlaybookRule, PlaybookType } from "@/lib/modules/types";
import { useOps } from "@/lib/store/ops";

const types: PlaybookType[] = ["Arrendamiento", "Locación", "NDA", "Laboral"];

export function PlaybookView() {
  const { rules, setRules } = useOps();
  const [type, setType] = useState<PlaybookType>("Arrendamiento");
  const [editing, setEditing] = useState<PlaybookRule | null>(null);
  const visible = rules.filter((rule) => rule.type === type);

  function save(rule: PlaybookRule) {
    const exists = rules.some((item) => item.id === rule.id);
    setRules(exists ? rules.map((item) => (item.id === rule.id ? rule : item)) : [rule, ...rules]);
    setEditing(null);
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-5 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Playbook del estudio</h1>
          <p className="mt-1 text-sm text-ink-2">Posición estándar, repliegue y línea roja. El revisor contrasta los hallazgos con estas reglas.</p>
        </div>
        <button
          type="button"
          className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground"
          onClick={() =>
            setEditing({
              id: `pb-${Date.now()}`,
              type,
              title: "",
              standard: "",
              fallback: "",
              redLine: "",
              criterion: "",
              detect: "",
            })
          }
        >
          Añadir regla
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {types.map((item) => (
          <button
            key={item}
            type="button"
            className={`rounded-md border px-3 py-1.5 text-sm ${type === item ? "border-primary bg-primary-subtle" : "border-border"}`}
            onClick={() => setType(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3">
        {visible.map((rule) => (
          <article key={rule.id} className="rounded-[12px] border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-serif text-xl">{rule.title}</h2>
              <button type="button" className="text-xs text-primary-text" onClick={() => setEditing(rule)}>
                Editar
              </button>
            </div>
            <dl className="mt-3 grid gap-2 text-sm md:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-3">Estándar</dt>
                <dd className="mt-1 leading-6">{rule.standard}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">Repliegue</dt>
                <dd className="mt-1 leading-6">{rule.fallback}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-3">Línea roja</dt>
                <dd className="mt-1 leading-6">{rule.redLine}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-ink-2">{rule.criterion}</p>
          </article>
        ))}
      </div>

      {editing && (
        <form
          className="mt-4 grid gap-2 rounded-[12px] border border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            save(editing);
          }}
        >
          <h2 className="text-sm font-medium">Editar regla</h2>
          {(
            [
              ["title", "Título"],
              ["standard", "Posición estándar"],
              ["fallback", "Posición de repliegue"],
              ["redLine", "Línea roja"],
              ["criterion", "Criterio interno"],
              ["detect", "Patrón de detección"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="text-sm">
              {label}
              <input
                value={editing[key]}
                onChange={(event) => setEditing({ ...editing, [key]: event.target.value })}
                className="mt-1 w-full rounded-md border border-border px-3 py-2"
              />
            </label>
          ))}
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
              Guardar
            </button>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
