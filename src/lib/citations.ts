import { jurisprudence } from "@/lib/data/jurisprudence";
import { demoSourceName } from "@/lib/sources/adapter";
import type { Citation } from "@/lib/types";

export function citationFromSource(sourceId: string, index?: number): Citation | null {
  const record = jurisprudence.find((item) => item.id === sourceId);
  if (!record) return null;
  return {
    id: `cite-${record.id}`,
    sourceId: record.id,
    label: index ? String(index) : record.caseNumber,
    title: record.title,
    locator: `Demo · ${demoSourceName(record)} · ${record.caseNumber} · ${record.date}`,
    excerpt: record.excerpt,
    url: record.url,
    demo: record.demo,
    kind: record.entity === "Doctrina" ? "doctrina" : "jurisprudencia",
  };
}

export function citationsFromIds(ids: string[]): Citation[] {
  return ids
    .map((id, index) => citationFromSource(id, index + 1))
    .filter((item): item is Citation => Boolean(item));
}

export function formatCitationLine(citation: Citation) {
  return `${citation.title}. ${citation.locator}. ${citation.excerpt}`;
}
