import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog/types";
import { formatDate, readingMinutes } from "@/lib/blog/posts";
import { cn } from "@/lib/cn";

export function BlogCard({ post, headingLevel = "h3", featured = false }: { post: BlogPost; headingLevel?: "h2" | "h3"; featured?: boolean }) {
  const Heading = headingLevel;
  return (
    <article
      className={cn("group pub-card relative flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(17,29,54,0.45)]", featured && "lg:flex-row")}
      data-category={post.category}
    >
      <div className={cn("relative aspect-[16/9] w-full overflow-hidden", featured && "lg:aspect-auto lg:w-[55%]")}>
        <Image
          src={post.cover}
          alt={post.coverAlt}
          fill
          sizes={featured ? "(min-width: 1024px) 680px, 100vw" : "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"}
          className="object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 rounded-[8px] bg-[#0A1428]/80 px-2 py-1 font-display text-[11px] font-bold uppercase tracking-[0.1em] text-white backdrop-blur">
          {post.category}
        </span>
      </div>
      <div className={cn("flex flex-1 flex-col p-5", featured && "lg:p-8")}>
        <p className="text-[12.5px] pub-ink-3">
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time> · {readingMinutes(post)} min de lectura
        </p>
        <Heading className={cn("mt-2 font-display font-extrabold leading-[1.2] tracking-[-0.025em] pub-ink", featured ? "text-[24px] lg:text-[30px]" : "text-[18px]")}>
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:rounded-[20px]">
            {post.title}
          </Link>
        </Heading>
        <p className="mt-3 text-[14.5px] leading-[1.65] pub-ink-2">{post.excerpt}</p>
        <ul className="mt-auto flex flex-wrap gap-1.5 pt-4" aria-label="Etiquetas">
          {post.tags.map((tag) => (
            <li key={tag} className="rounded-[7px] px-2 py-0.5 text-[12px] pub-chip">{tag}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}
