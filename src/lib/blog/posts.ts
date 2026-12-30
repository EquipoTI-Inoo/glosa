import { brandAsset } from "@/lib/brand-assets";
import type { BlogPost } from "@/lib/blog/types";
import { post as p1 } from "@/content/blog/inteligencia-artificial-para-abogados-peru";
import { post as p2 } from "@/content/blog/como-verificar-citas-ia-juridica";
import { post as p3 } from "@/content/blog/revision-de-contratos-con-ia";
import { post as p4 } from "@/content/blog/ley-29733-ia-estudios-juridicos";
import { post as p5 } from "@/content/blog/buscar-jurisprudencia-peruana-con-ia";
import { post as p6 } from "@/content/blog/redaccion-de-escritos-legales-con-ia";

/** Orden editorial (el primero es el destacado). Solo publicados. */
export const POSTS: BlogPost[] = [p1, p2, p3, p4, p5, p6].filter((p) => !p.draft);

export function getPublishedPosts() {
  return POSTS;
}

export function getPost(slug: string) {
  return POSTS.find((p) => p.slug === slug) ?? null;
}

export function latestPosts(n = 3) {
  return POSTS.slice(0, n);
}

export function relatedPosts(post: BlogPost) {
  return post.related.map(getPost).filter((p): p is BlogPost => Boolean(p));
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[¿?¡!.,:;()«»"']/g, "")
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function tableOfContents(post: BlogPost) {
  return post.body
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const text = line.slice(3).trim();
      return { id: slugify(text), text };
    });
}

export function wordCount(post: BlogPost) {
  const text = [post.intro, post.quickAnswer, post.body, ...post.faq.flatMap((f) => [f.q, f.a])].join(" ");
  return text.replace(/[#|*>\-\[\]()]/g, " ").split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
}

export function readingMinutes(post: BlogPost) {
  return Math.max(1, Math.round(wordCount(post) / 220));
}

export const CATEGORIES = Array.from(new Set(POSTS.map((p) => p.category)));

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  return `${d} de ${months[m - 1]} de ${y}`;
}

/** Imagen Open Graph 1200×630 por artículo (generada por scripts/generate-og.mjs). */
export function ogImageFor(slug: string) {
  return brandAsset(`/og/blog/${slug}.jpg`);
}
