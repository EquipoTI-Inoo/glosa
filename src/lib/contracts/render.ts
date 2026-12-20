import type { ContractTemplate } from "@/lib/types";

export type TemplateValues = Record<string, string>;

export function defaultValues(template: ContractTemplate): TemplateValues {
  return Object.fromEntries(
    template.variables.map((variable) => [variable.id, variable.defaultValue ?? ""]),
  );
}

export function defaultClauses(template: ContractTemplate) {
  return template.clauses.filter((clause) => clause.defaultOn).map((clause) => clause.id);
}

function formatDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function jurisdictionText(value: string) {
  if (value === "arbitraje-ccl") {
    return "Cualquier controversia se resolverá mediante arbitraje de derecho administrado por el Centro de Arbitraje de la Cámara de Comercio de Lima, con sede en Lima, un (1) árbitro e idioma castellano, conforme al Decreto Legislativo 1071.";
  }
  return "Las partes se someten a la competencia de los jueces y tribunales del distrito judicial de Lima, con renuncia expresa a cualquier otro fuero.";
}

export function renderContract(
  template: ContractTemplate,
  values: TemplateValues,
  selectedClauseIds: string[],
) {
  const selected = new Set(selectedClauseIds);
  let output = template.body.replaceAll(
    "{{jurisdiccion_texto}}",
    jurisdictionText(values.jurisdiccion ?? "Lima"),
  );

  for (const clause of template.clauses) {
    const token = `{{clause:${clause.id}}}`;
    const replacement = selected.has(clause.id)
      ? `${clause.title.toUpperCase()}\n${clause.body}`
      : "";
    output = output.replaceAll(token, replacement);
  }

  for (const variable of template.variables) {
    const raw = values[variable.id] ?? "";
    const rendered = variable.type === "date" ? formatDate(raw) : raw;
    output = output.replaceAll(`{{${variable.id}}}`, rendered || `[${variable.label}]`);
  }

  return output.replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

export function missingRequired(template: ContractTemplate, values: TemplateValues) {
  return template.variables
    .filter((variable) => variable.required && !values[variable.id]?.trim())
    .map((variable) => variable.label);
}
