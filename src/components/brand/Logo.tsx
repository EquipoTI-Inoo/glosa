import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";

export function Logo({
  compact = false,
  force = "light",
  className,
}: {
  compact?: boolean;
  force?: "light" | "dark";
  className?: string;
}) {
  const src = compact
    ? "/brand/lexia-isotipo.svg"
    : force === "dark"
      ? "/brand/lexia-logo-claro.svg"
      : "/brand/lexia-logo-oscuro.svg";

  return (
    <span className={cn("inline-flex items-center", compact ? "h-8 w-8" : "h-7", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={brand.name}
        className={compact ? "h-8 w-8" : "h-[26px] w-auto"}
      />
    </span>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/lexia-isotipo.svg" alt={brand.name} className={cn("h-8 w-8", className)} />
  );
}

export function AlexiaMark({
  size = "md",
  className,
}: {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const dims =
    size === "xs"
      ? "h-5 w-5"
      : size === "sm"
        ? "h-7 w-7"
        : size === "lg"
          ? "h-10 w-10"
          : "h-8 w-8";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/alexia-marca.svg"
      alt="Alexia"
      className={cn("shrink-0 rounded-[8px]", dims, className)}
    />
  );
}
