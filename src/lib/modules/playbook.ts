import type { PlaybookRule, PlaybookType } from "@/lib/modules/types";

export function detectPlaybookType(text: string): PlaybookType | null {
  const value = text.toLowerCase();
  if (value.includes("arrendamiento")) return "Arrendamiento";
  if (value.includes("locación") || value.includes("locacion")) return "Locación";
  if (value.includes("confidencialidad") || value.includes("nda")) return "NDA";
  if (value.includes("trabajo") || value.includes("trabajador")) return "Laboral";
  return null;
}

export type PlaybookConflict = {
  ruleId: string;
  title: string;
  detail: string;
  excerpt: string;
};

export function playbookConflicts(text: string, rules: PlaybookRule[]): PlaybookConflict[] {
  const type = detectPlaybookType(text);
  if (!type) return [];
  return rules
    .filter((rule) => rule.type === type)
    .flatMap((rule) => {
      const pattern = new RegExp(rule.detect, "i");
      const matched = pattern.test(text);
      const expectsPresence = rule.detect.includes("29733") || rule.detect === "honorarios";
      const conflict = expectsPresence ? !matched : matched;
      if (!conflict) return [];
      const excerptMatch = text.match(pattern);
      return [
        {
          ruleId: rule.id,
          title: rule.title,
          detail: `${rule.criterion} Línea roja: ${rule.redLine}`,
          excerpt: excerptMatch?.[0] ?? "El contrato no contiene el estándar exigido por el playbook.",
        },
      ];
    });
}
