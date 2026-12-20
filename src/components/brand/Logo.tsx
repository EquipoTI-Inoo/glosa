import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-fg"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
          <path
            d="M6 5.5h7.5c2.4 0 4 1.5 4 3.6 0 1.6-.9 2.8-2.3 3.3 1.8.4 3 1.8 3 3.7 0 2.4-1.9 4.4-4.8 4.4H6V5.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M9 9.2h4.2M9 15.2h5.2" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-serif text-lg tracking-tight">{brand.name}</span>
          <span className={cn("block text-[11px] text-muted")}>Estudio · Perú</span>
        </span>
      )}
    </div>
  );
}
