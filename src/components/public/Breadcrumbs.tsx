import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/public/JsonLd";
import { cn } from "@/lib/cn";
import { breadcrumbLd, type Crumb } from "@/lib/seo/jsonld";

export function Breadcrumbs({ items, tone = "dark" }: { items: Crumb[]; tone?: "dark" | "light" }) {
  const all: Crumb[] = [{ name: "Inicio", path: "/" }, ...items];
  return (
    <>
      <nav aria-label="Miga de pan" data-quiet className={cn("w-fit", tone === "dark" ? "text-white/70" : "pub-ink-3")}>
        <ol className="flex flex-wrap items-center gap-1.5 text-[13px]">
          {all.map((crumb, i) => {
            const last = i === all.length - 1;
            return (
              <li key={crumb.path} className="inline-flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={13} aria-hidden="true" className="opacity-60" />}
                {last ? (
                  <span aria-current="page" className={tone === "dark" ? "text-white" : "pub-ink"}>{crumb.name}</span>
                ) : (
                  <Link href={crumb.path} className="hover:underline">{crumb.name}</Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(all)} />
    </>
  );
}
