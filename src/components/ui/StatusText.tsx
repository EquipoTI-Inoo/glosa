import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  high: "lx-status lx-status-high",
  medium: "lx-status lx-status-medium",
  low: "lx-status lx-status-low",
  muted: "lx-status lx-status-muted",
} as const;

/** Estado en texto con punto de color, sin insignia ni pastilla. */
export function StatusText({
  tone = "muted",
  children,
  className,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn(tones[tone], className)}>{children}</span>;
}
