import { casePrimaryLabel, caseTag } from "@/lib/cases/display";
import { cn } from "@/lib/cn";
import type { Matter } from "@/lib/types";

export function PartyBadge({ party, dark = false }: { party: Matter["representedParty"]; dark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center text-[13px] font-medium",
        dark ? "text-white/90" : "text-ink-2",
      )}
    >
      {party}
    </span>
  );
}

export function CaseIdentity({
  matter,
  dark = false,
  compact = false,
}: {
  matter: Matter;
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-center gap-1.5", compact && "max-w-full")}>
      <span className={cn("min-w-0 max-w-full break-words font-medium", dark ? "text-white" : "text-ink")}>{casePrimaryLabel(matter)}</span>
      <PartyBadge party={matter.representedParty} dark={dark} />
      <span className={cn("font-mono text-[12px]", dark ? "text-white/55" : "text-ink-3")}>{matter.code}</span>
      {!compact && matter.title !== caseTag(matter) ? (
        <span className={cn("min-w-0 break-words text-[12px]", dark ? "text-white/55" : "text-ink-3")}>{matter.title}</span>
      ) : null}
    </span>
  );
}
