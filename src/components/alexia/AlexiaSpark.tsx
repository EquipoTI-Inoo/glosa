import { cn } from "@/lib/cn";

export type AlexiaSparkVariant = "destello" | "monograma" | "pluma";
export type AlexiaSparkTone = "auto" | "gold" | "navy" | "light";

/** Variante activa en toda la app. Cambiar aquí aplica barra, panel, chat y extensión. */
export const ALEXIA_SPARK_VARIANT: AlexiaSparkVariant = "destello";

const GOLD = "#C2A15A";
const GOLD_SOFT = "#E2C98A";
const NAVY = "#1B2F5B";

function palette(tone: AlexiaSparkTone) {
  if (tone === "navy") return { main: NAVY, soft: "#34508A", spark: GOLD };
  if (tone === "light") return { main: GOLD_SOFT, soft: "#F3E6C4", spark: "#FFFFFF" };
  return { main: GOLD, soft: GOLD_SOFT, spark: GOLD_SOFT };
}

/**
 * Destello propio de Alexia: cuatro puntas asimétricas y un destello menor.
 * No replica el icono de Breeze; usa oro y azul noche de LexIA.
 */
export function AlexiaSpark({
  size = 24,
  variant = ALEXIA_SPARK_VARIANT,
  tone = "auto",
  className,
  title,
}: {
  size?: number;
  variant?: AlexiaSparkVariant;
  tone?: AlexiaSparkTone;
  className?: string;
  title?: string;
}) {
  const colors = palette(tone === "auto" ? "gold" : tone);
  const labelled = Boolean(title);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={cn("shrink-0", className)}
      role={labelled ? "img" : "presentation"}
      aria-hidden={labelled ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      {variant === "destello" && (
        <>
          <path
            d="M22 4.5c.7 7.4 3.2 12.2 9.8 14.2-6.2 1.6-9 6.4-9.6 14.6-.8-8-3.6-12.8-9.8-14.6C18.8 16.6 21.2 11.8 22 4.5Z"
            fill={colors.main}
          />
          <path
            d="M22.2 10.2c.4 4.2 1.8 6.8 5.2 8-3.4 1-4.8 3.6-5.1 8-.5-4.4-2-7-5.2-8 3.3-1.2 4.7-3.8 5.1-8Z"
            fill={colors.soft}
          />
          <path d="M36.5 28.2c.3 2.6 1.2 4.2 3.4 4.9-2.1.6-3.1 2.2-3.3 5-.3-2.7-1.3-4.3-3.4-4.9 2.2-.7 3.1-2.3 3.3-5Z" fill={colors.spark} />
        </>
      )}
      {variant === "monograma" && (
        <>
          <path
            d="M24 3.8c.8 8 3.6 13.2 10.6 15.4-6.8 1.8-9.8 7-10.4 16.2-.8-9-3.8-14.2-10.6-16.2C20.4 17 23.2 11.8 24 3.8Z"
            fill={colors.main}
          />
          <path d="M24 16.2 19.4 30h2.5l.9-2.6h4.4L28.1 30h2.5L24 16.2Zm0 4.3 1.6 4.6h-3.2L24 20.5Z" fill={tone === "light" ? NAVY : "#0A1428"} />
          <path d="M37.2 31.4c.25 2.2 1 3.5 2.8 4.1-1.8.5-2.6 1.8-2.8 4.1-.25-2.2-1.05-3.5-2.8-4.1 1.8-.6 2.55-1.9 2.8-4.1Z" fill={colors.spark} />
        </>
      )}
      {variant === "pluma" && (
        <>
          <path
            d="M23.2 4.2c.7 7.2 3.1 11.8 9.4 13.8-6 1.6-8.7 6.2-9.3 14.2-.8-7.8-3.5-12.4-9.4-14.2 6.2-2 8.6-6.6 9.3-13.8Z"
            fill={colors.main}
          />
          <path d="M28.8 27.5c4.8 1.4 8.2 5.2 9.4 11.2-3.6-1.2-6.4-1.1-9.2.6 1.2-3.8.8-7.6-.2-11.8Z" fill={colors.soft} />
          <path d="M18.6 33.8c2.4 2.8 3.2 6.2 2.6 10.2-2.2-2.4-4.6-3.4-7.4-3.2 2.2-2 3.8-4.4 4.8-7Z" fill={colors.main} />
          <path d="M36.8 14.6c.22 1.8.84 2.9 2.3 3.4-1.46.42-2.1 1.5-2.28 3.4-.2-1.86-.84-2.94-2.3-3.4 1.46-.5 2.08-1.6 2.28-3.4Z" fill={colors.spark} />
        </>
      )}
    </svg>
  );
}
