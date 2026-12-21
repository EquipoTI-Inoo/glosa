"use client";

import Link from "next/link";
import { useWorkspace } from "@/lib/store/workspace";

export function RegisterTimeLink({
  task,
  narrative,
  minutes,
}: {
  task: string;
  narrative: string;
  minutes: number;
}) {
  const { activeMatter } = useWorkspace();
  const params = new URLSearchParams({
    matter: activeMatter.id,
    task,
    glosa: narrative,
    minutes: String(minutes),
  });
  return (
    <Link
      href={`/horas?${params.toString()}`}
      className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-surface-2"
    >
      Registrar tiempo
    </Link>
  );
}
