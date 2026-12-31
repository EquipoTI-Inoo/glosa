import { AlexiaSpark } from "@/components/alexia/AlexiaSpark";
import type { AlexiaAvatarSize } from "@/components/alexia/AlexiaAvatar";
import { brand } from "@/lib/brand";
import { brandAsset } from "@/lib/brand-assets";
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
  const src = brandAsset(
    compact
      ? "/brand/lexia-isotipo.svg"
      : force === "dark"
        ? "/brand/lexia-logo-claro.svg"
        : "/brand/lexia-logo-oscuro.svg",
  );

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
    <img src={brandAsset("/brand/lexia-isotipo.svg")} alt={brand.name} className={cn("h-8 w-8", className)} />
  );
}

export function AlexiaMark({
  size = "md",
  className,
}: {
  size?: Exclude<AlexiaAvatarSize, "xl">;
  className?: string;
}) {
  const px = size === "xs" ? 16 : size === "sm" ? 24 : size === "lg" ? 48 : 32;
  return <AlexiaSpark size={px} className={className} />;
}
