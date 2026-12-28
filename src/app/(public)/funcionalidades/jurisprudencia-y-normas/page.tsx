import { FeatureTemplate } from "@/components/public/FeatureTemplate";
import { getFeaturePage } from "@/lib/public/features";
import { pageMetadata } from "@/lib/seo/site";

const page = getFeaturePage("jurisprudencia-y-normas");

export const metadata = pageMetadata({ title: page.title, description: page.description, path: page.path });

export default function Page() {
  return <FeatureTemplate page={page} />;
}
