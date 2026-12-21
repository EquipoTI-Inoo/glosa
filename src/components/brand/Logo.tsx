import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";

export function Logo({
  compact = false,
  force = "light",
}: {
  compact?: boolean;
  force?: "light" | "dark";
}) {
  const mode = force;
  const src = compact
    ? "/brand/isotipo.svg"
    : mode === "dark"
      ? "/brand/logo-dark.svg"
      : "/brand/logo-light.svg";

  return (
    <span className={cn("inline-flex items-center", compact ? "h-8 w-8" : "h-8")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={brand.name}
        className={compact ? "h-8 w-8" : "h-8 w-auto"}
      />
    </span>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/isotipo.svg" alt="" className={cn("h-10 w-10", className)} />
  );
}
