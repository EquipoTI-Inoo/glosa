import type { Client, Matter, RepresentedParty } from "@/lib/types";

export const REPRESENTED_PARTIES: RepresentedParty[] = [
  "Demandante",
  "Demandado",
  "Tercero",
  "Denunciante",
  "Denunciado",
  "Asesorado",
  "Otra",
];

export function caseTag(matter: Pick<Matter, "tag" | "title">) {
  return matter.tag?.trim() || matter.title;
}

export function casePrimaryLabel(matter: Pick<Matter, "tag" | "title" | "client">) {
  const client = matter.client?.trim() || "Sin cliente";
  return `${caseTag(matter)} · ${client}`;
}

export function caseSearchHaystack(matter: Matter) {
  return [
    matter.tag,
    matter.title,
    matter.client,
    matter.representedParty,
    matter.code,
    matter.counterparty,
    matter.area,
  ]
    .join(" ")
    .toLowerCase();
}

export function clientSearchHaystack(client: Client) {
  return [client.name, client.taxId, client.kind, client.contact, client.email, client.phone, client.notes]
    .join(" ")
    .toLowerCase();
}

export function normalizeMatter(raw: Partial<Matter> & { id: string }): Matter {
  return {
    id: raw.id,
    code: raw.code ?? "",
    title: raw.title ?? "Nuevo caso",
    tag: raw.tag?.trim() || raw.title || "Nuevo caso",
    clientId: raw.clientId ?? "",
    client: raw.client ?? "",
    counterparty: raw.counterparty ?? "",
    representedParty: REPRESENTED_PARTIES.includes(raw.representedParty as RepresentedParty)
      ? (raw.representedParty as RepresentedParty)
      : "Asesorado",
    area: raw.area ?? "",
    forum: raw.forum ?? "",
    status: raw.status === "activo" || raw.status === "en espera" || raw.status === "cerrado" ? raw.status : "activo",
    lawyer: raw.lawyer ?? "",
    description: raw.description ?? "",
    notes: raw.notes ?? "",
    updatedAt: raw.updatedAt ?? new Date().toISOString().slice(0, 10),
  };
}
