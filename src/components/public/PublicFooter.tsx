import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { brand } from "@/lib/brand";
import { FOOTER_COLUMNS } from "@/lib/public/nav";
import { POSTS } from "@/lib/blog/posts";

export function PublicFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0A1428] text-white">
      <div className="mx-auto max-w-[1240px] px-4 pb-8 pt-16 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-[1.3fr_repeat(3,1fr)] lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo force="dark" />
            <p className="mt-4 max-w-[300px] text-[14px] leading-[1.65] text-white/75">
              {brand.productLine} en el Perú, con Alexia y fuentes que puedes verificar.
            </p>
            <p className="mt-4 max-w-[320px] text-[12.5px] leading-[1.6] text-white/60">{brand.disclaimer}</p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/60">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-[14px] text-white/82 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label="Guías del blog" className="md:col-span-3 lg:col-span-1">
            <p className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/60">Guías</p>
            <ul className="mt-4 space-y-2.5">
              {POSTS.slice(0, 4).map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} className="text-[14px] leading-[1.45] text-white/82 transition hover:text-white">
                    {post.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none select-none px-2 text-center font-display font-extrabold leading-[0.8] tracking-[-0.06em]">
        <span className="v6-grad block text-[27vw] lg:text-[300px]">LexIA</span>
      </div>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 border-t border-white/10 px-4 py-6 text-[12.5px] text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <p>© 2026 {brand.name}. Inteligencia jurídica para estudios en el Perú. Lima, Perú.</p>
        <p>
          <Link href="/privacidad" className="hover:text-white">Política de privacidad</Link>
          <span className="mx-2">·</span>
          <Link href="/demo" className="hover:text-white">Contacto y demostración</Link>
        </p>
      </div>
    </footer>
  );
}
