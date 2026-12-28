"use client";

import { useState } from "react";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import type { CaseItemKind } from "@/lib/types";

export function SaveToCase({
  kind,
  title,
  body,
  href,
  disabled = false,
}: {
  kind: CaseItemKind;
  title: string;
  body: string;
  href: string;
  disabled?: boolean;
}) {
  const { cases, activeMatter, saveCaseItem } = useWorkspace();
  const [caseId, setCaseId] = useState(activeMatter.id);
  const [saved, setSaved] = useState(false);

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
      <label className="min-w-0 max-w-full text-xs text-ink-2">
        Caso
        <select
          value={caseId}
          onChange={(event) => setCaseId(event.target.value)}
          className="ml-1 w-[min(100%,180px)] max-w-full truncate rounded-md border border-border bg-card px-2 py-1 text-xs"
        >
          {cases.map((item) => (
            <option key={item.id} value={item.id}>
              {casePrimaryLabel(item)} · {item.representedParty}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="rounded-md border border-border px-2.5 py-1 text-xs hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        title={disabled ? "Corrige los datos antes de guardar" : undefined}
        onClick={() => {
          if (disabled) return;
          saveCaseItem({
            id: `item-${Date.now()}`,
            caseId,
            kind,
            title,
            body,
            href,
            updatedAt: new Date().toISOString().slice(0, 10),
          });
          setSaved(true);
        }}
      >
        {saved ? "Guardado en el caso" : "Guardar en un caso"}
      </button>
    </div>
  );
}
