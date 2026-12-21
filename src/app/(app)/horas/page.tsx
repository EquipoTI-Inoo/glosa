import { Suspense } from "react";
import { TimesheetView } from "@/components/horas/TimesheetView";

export default function HorasPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-ink-2">Cargando horas…</p>}>
      <TimesheetView />
    </Suspense>
  );
}
