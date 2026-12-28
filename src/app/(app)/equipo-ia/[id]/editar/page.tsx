import { AgentStudio } from "@/components/equipo/AgentStudio";

export default async function EditarAgentePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AgentStudio key={id} agentId={id} />;
}
