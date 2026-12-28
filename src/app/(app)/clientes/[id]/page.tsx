import { ClientDetailView } from "@/components/clients/ClientDetailView";

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientDetailView clientId={id} />;
}
