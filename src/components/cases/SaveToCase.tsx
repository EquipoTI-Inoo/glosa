"use client";

import { useId, useState } from "react";
import { Briefcase, Check, FolderInput } from "lucide-react";
import { casePrimaryLabel } from "@/lib/cases/display";
import { useWorkspace } from "@/lib/store/workspace";
import { IconButton } from "@/components/ui/IconButton";
import type { CaseItemKind } from "@/lib/types";

export function SaveToCase({
  kind,
  title,
  body,
  href,
  disabled = false,
  linkContext = false,
}: {
  kind: CaseItemKind;
  title: string;
  body: string;
  href: string;
  disabled?: boolean;
  /** Si es true, el selector es también el caso en contexto (activeMatterId): lo refleja y lo cambia. */
  linkContext?: boolean;
}) {
  const { cases, activeMatter, saveCaseItem, setActiveMatterId } = useWorkspace();
  const [localCaseId, setLocalCaseId] = useState(activeMatter.id);
  const caseId = linkContext ? activeMatter.id : localCaseId;
  const selectLabel = linkContext ? "Caso de la revisión y de destino" : "Caso de destino";
  const [saved, setSaved] = useState(false);
  const selectId = useId();

  return (
    <div className="flex min-w-0 max-w-full items-center gap-1">
      {/* Ícono + select compacto: sin etiqueta flotante que se monte sobre el borde. */}
      <div className="flex h-9 min-w-0 max-w-full items-center gap-1.5 rounded-md border border-line bg-surface pl-2 focus-within:ring-2 focus-within:ring-primary/40 sm:h-8">
        <Briefcase className="h-4 w-4 shrink-0 text-ink-2" aria-hidden="true" />
        <label htmlFor={selectId} className="sr-only">
          {selectLabel}
        </label>
        <select
          id={selectId}
          value={caseId}
          title={selectLabel}
          onChange={(event) => {
            if (linkContext) setActiveMatterId(event.target.value);
            else setLocalCaseId(event.target.value);
            setSaved(false);
          }}
          className="h-full w-[150px] min-w-0 max-w-full truncate rounded-r-md border-0 bg-transparent pr-1 text-xs text-ink focus:outline-none"
        >
          {cases.map((item) => (
            <option key={item.id} value={item.id}>
              {casePrimaryLabel(item)} · {item.representedParty}
            </option>
          ))}
        </select>
      </div>
      <IconButton
        label={saved ? "Guardado en el caso" : "Guardar en un caso"}
        title={disabled ? "Corrige los datos antes de guardar" : undefined}
        icon={saved ? <Check /> : <FolderInput />}
        variant={saved ? "active" : "default"}
        disabled={disabled}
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
      />
      <span className="sr-only" role="status">{saved ? "Guardado en el caso" : ""}</span>
    </div>
  );
}
