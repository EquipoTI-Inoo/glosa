import { HomeView } from "@/components/public/home/HomeView";
import { JsonLd } from "@/components/public/JsonLd";
import { softwareLd, websiteLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "IA jurídica para abogados y estudios en Perú | LexIA",
  description:
    "LexIA, plataforma de inteligencia jurídica para estudios en Perú. Trabaja con Alexia, verifica cada cita en su fuente y mantén el criterio del abogado.",
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HomeView />
      <JsonLd data={[websiteLd(), softwareLd()]} />
    </>
  );
}
