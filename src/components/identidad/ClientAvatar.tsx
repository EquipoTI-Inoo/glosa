"use client";

import { useState } from "react";
import { initialsOf } from "@/lib/identidad/initials";
import { cn } from "@/lib/cn";

const SIZES = {
  xs: "size-6 rounded-[6px] text-[10px]",
  sm: "size-8 rounded-[8px] text-[11px]",
  md: "size-11 rounded-[10px] text-[13px]",
  lg: "size-16 rounded-[14px] text-[18px]",
};

/**
 * Logo del cliente (o del estudio) servido por la API autenticada; si no hay
 * logo o no carga, iniciales sobre azul noche con letra dorada.
 */
export function ClientAvatar({
  name,
  logoAssetId,
  size = "md",
  className,
  decorative = false,
}: {
  name: string;
  logoAssetId?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  /** Si el nombre ya se lee al lado, el avatar no repite la etiqueta. */
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const showLogo = Boolean(logoAssetId) && failed !== logoAssetId;
  const label = decorative ? undefined : showLogo ? `Logo de ${name}` : `Iniciales de ${name}`;
  if (showLogo) {
    return (
      <span className={cn("inline-grid shrink-0 place-items-center overflow-hidden border border-border bg-white", SIZES[size], className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/identidad/archivos/${encodeURIComponent(logoAssetId!)}`}
          alt={label ?? ""}
          loading="lazy"
          className="h-full w-full object-contain p-[3px]"
          onError={() => setFailed(logoAssetId ?? null)}
        />
      </span>
    );
  }
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={label}
      aria-hidden={decorative || undefined}
      className={cn(
        "inline-grid shrink-0 select-none place-items-center bg-[#0F1E3D] font-semibold tracking-wide text-[#DCCFA6]",
        SIZES[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
