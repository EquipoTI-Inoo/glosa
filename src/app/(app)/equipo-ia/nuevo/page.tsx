import { AgentStudio } from "@/components/equipo/AgentStudio";

export default async function NuevoAgentePage({ searchParams }: { searchParams: Promise<{ plantilla?: string | string[] }> }) {
  const { plantilla } = await searchParams;
  const key = typeof plantilla === "string" ? plantilla : undefined;
  return <AgentStudio key={key ?? "nuevo"} template={key} />;
}
