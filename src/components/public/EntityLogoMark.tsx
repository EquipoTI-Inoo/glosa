import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type MarkProps = { className?: string };

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="currentColor" opacity="0.1" />
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

function Monogram({ children, y = 24.5 }: { children: string; y?: number }) {
  return (
    <text
      x="16"
      y={y}
      textAnchor="middle"
      fill="currentColor"
      stroke="none"
      fontSize={children.length > 2 ? 6.2 : 7.2}
      fontWeight="800"
      fontFamily="var(--font-display), ui-sans-serif, sans-serif"
    >
      {children}
    </text>
  );
}

/** Balanza y columnas: Poder Judicial. */
function PoderJudicialMark() {
  return (
    <Frame>
      <path d="M8 22.5h16M10 22.5V14M16 22.5V12.5M22 22.5V14M9 14h14" />
      <path d="M16 8.5v4M11.5 11.5h9" />
      <path d="M11.5 11.5 9.5 15.5h4L11.5 11.5ZM20.5 11.5 18.5 15.5h4L20.5 11.5Z" />
      <Monogram y={28.2}>PJ</Monogram>
    </Frame>
  );
}

/** Escudo constitucional. */
function TribunalConstitucionalMark() {
  return (
    <Frame>
      <path d="M16 6.5 24 9.2v6.2c0 5.2-3.4 8.4-8 10.1-4.6-1.7-8-4.9-8-10.1V9.2L16 6.5Z" />
      <path d="M16 11v8M13 14.5h6" />
      <Monogram y={28.4}>TC</Monogram>
    </Frame>
  );
}

/** Balanza de la Corte Suprema. */
function CorteSupremaMark() {
  return (
    <Frame>
      <path d="M16 7.5v14M10 21.5h12" />
      <path d="M8.5 11.5h15" />
      <path d="M8.5 11.5 6.5 16h4L8.5 11.5ZM23.5 11.5 21.5 16h4L23.5 11.5Z" />
      <Monogram y={28.2}>CS</Monogram>
    </Frame>
  );
}

/** Hemiciclo del Congreso. */
function CongresoMark() {
  return (
    <Frame>
      <path d="M6.5 20.5a9.5 9.5 0 0 1 19 0" />
      <path d="M9.5 20.5a6.5 6.5 0 0 1 13 0" />
      <path d="M16 11.2v3.2" />
      <circle cx="16" cy="10" r="1.1" fill="currentColor" stroke="none" />
      <Monogram y={27.6}>CR</Monogram>
    </Frame>
  );
}

/** Sello tributario. */
function SunatMark() {
  return (
    <Frame>
      <circle cx="16" cy="13.2" r="6.2" />
      <path d="M16 9.6v7.2M13.6 11.4h3.4a1.5 1.5 0 0 1 0 3H14a1.5 1.5 0 0 0 0 3h4.2" />
      <Monogram y={28}>S</Monogram>
    </Frame>
  );
}

/** Sello del Tribunal Fiscal, distinto del de SUNAT. */
function TribunalFiscalMark() {
  return (
    <Frame>
      <path d="M8 8.5h16v11.5H8z" />
      <path d="M11 12h10M11 15.2h7" />
      <circle cx="21.2" cy="17.6" r="2.1" />
      <Monogram y={28.2}>TF</Monogram>
    </Frame>
  );
}

/** Escudo de competencia. */
function IndecopiMark() {
  return (
    <Frame>
      <path d="M16 6.8 23.5 9.6v5.4c0 4.8-3.1 7.8-7.5 9.4-4.4-1.6-7.5-4.6-7.5-9.4V9.6L16 6.8Z" />
      <path d="M12.2 14.2 15 17l5-5.4" />
      <Monogram y={28.4}>IN</Monogram>
    </Frame>
  );
}

/** Sello de contrataciones. */
function OsceMark() {
  return (
    <Frame>
      <rect x="8" y="7.5" width="16" height="12" rx="2" />
      <path d="M11 11.2h10M11 14.4h6.5" />
      <path d="M18.5 16.8 20 18.4l3-3.4" />
      <Monogram y={28}>OS</Monogram>
    </Frame>
  );
}

/** Contrataciones con marca de eficiencia. */
function OeceMark() {
  return (
    <Frame>
      <rect x="8" y="7.5" width="16" height="12" rx="2" />
      <path d="M11 14.8 14.2 11l2.2 2.4L21 9.6" />
      <Monogram y={28}>OE</Monogram>
    </Frame>
  );
}

/** Barras del mercado de valores. */
function SmvMark() {
  return (
    <Frame>
      <path d="M8.5 20.5V15M13.5 20.5V11.5M18.5 20.5v-7M23.5 20.5V9.5" />
      <path d="M7.5 21.5h17" />
      <Monogram y={28.2}>SMV</Monogram>
    </Frame>
  );
}

/** Columna bancaria. */
function SbsMark() {
  return (
    <Frame>
      <path d="M7.5 12.5 16 7.5l8.5 5" />
      <path d="M10 13.5v7M16 13.5v7M22 13.5v7M8.5 21h15" />
      <Monogram y={28.2}>SBS</Monogram>
    </Frame>
  );
}

/** Libro y sello registral. */
function SunarpMark() {
  return (
    <Frame>
      <path d="M8.5 8.5h11.5a2 2 0 0 1 2 2V21H10.5a2 2 0 0 0-2 2V8.5Z" />
      <path d="M11.5 12h7M11.5 15.2h5" />
      <circle cx="21.5" cy="19.5" r="2.4" />
      <Monogram y={28.2}>SR</Monogram>
    </Frame>
  );
}

/** Escudo laboral. */
function SunafilMark() {
  return (
    <Frame>
      <path d="M16 6.8 23.2 9.5v5.6c0 4.6-3 7.6-7.2 9.2-4.2-1.6-7.2-4.6-7.2-9.2V9.5L16 6.8Z" />
      <path d="M12.5 15.5h7M16 12.2v6.6" />
      <Monogram y={28.4}>SF</Monogram>
    </Frame>
  );
}

/** Hoja de fiscalización ambiental. */
function OefaMark() {
  return (
    <Frame>
      <path d="M16 21.5c0-7 4.8-11.2 9-12.2-1 6.6-4.2 10.4-9 12.2Z" />
      <path d="M16 21.5c0-5.4-3.2-8.6-7.2-9.6 1.2 5.2 3.6 8 7.2 9.6Z" />
      <path d="M16 21.5V12" />
      <Monogram y={28.2}>OEFA</Monogram>
    </Frame>
  );
}

/** Escudo de datos personales. */
function AnpdMark() {
  return (
    <Frame>
      <path d="M16 6.8 23.4 9.6v5.5c0 4.7-3.1 7.7-7.4 9.3-4.3-1.6-7.4-4.6-7.4-9.3V9.6L16 6.8Z" />
      <rect x="13.2" y="13.4" width="5.6" height="4.4" rx="1" />
      <path d="M14.4 13.4v-1.3a1.6 1.6 0 0 1 3.2 0v1.3" />
      <Monogram y={28.4}>AN</Monogram>
    </Frame>
  );
}

/** Columnas del ministerio. */
function MinjusdhMark() {
  return (
    <Frame>
      <path d="M7.5 12 16 7.2 24.5 12" />
      <path d="M10 13v7.2M16 13v7.2M22 13v7.2M8.5 20.8h15" />
      <Monogram y={28.2}>MJ</Monogram>
    </Frame>
  );
}

/** Marca de control. */
function ContraloriaMark() {
  return (
    <Frame>
      <circle cx="16" cy="13.5" r="6" />
      <path d="M13.2 13.6 15.2 15.6 19.2 11.4" />
      <Monogram y={28.2}>CG</Monogram>
    </Frame>
  );
}

/** Figura de amparo, abstracta. */
function DefensoriaMark() {
  return (
    <Frame>
      <circle cx="16" cy="10.2" r="2.2" />
      <path d="M11 20.5c.6-3.4 2.4-5 5-5s4.4 1.6 5 5" />
      <path d="M8.5 16.5c1.4-1 2.6-1.2 3.6-.4M23.5 16.5c-1.4-1-2.6-1.2-3.6-.4" />
      <Monogram y={28.2}>DP</Monogram>
    </Frame>
  );
}

/** Urna electoral. */
function JneMark() {
  return (
    <Frame>
      <path d="M9 13.5h14v8H9z" />
      <path d="M12 13.5V11h8v2.5" />
      <path d="M16 8.2v2.2" />
      <Monogram y={28.2}>JNE</Monogram>
    </Frame>
  );
}

/** Moneda y pilar del banco central. */
function BcrpMark() {
  return (
    <Frame>
      <circle cx="16" cy="13" r="5.6" />
      <path d="M16 9.6v6.8M13.8 11.2h3.2a1.4 1.4 0 0 1 0 2.8h-2.2a1.4 1.4 0 0 0 0 2.8h3.6" />
      <path d="M10 21.2h12" />
      <Monogram y={28.2}>BCRP</Monogram>
    </Frame>
  );
}

function FallbackMark({ short }: { short: string }) {
  const letters = short
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return (
    <Frame>
      <circle cx="16" cy="13" r="6" />
      <Monogram y={28}>{letters || "·"}</Monogram>
    </Frame>
  );
}

const MARKS: Record<string, () => ReactNode> = {
  "Poder Judicial": PoderJudicialMark,
  "Tribunal Constitucional": TribunalConstitucionalMark,
  "Corte Suprema": CorteSupremaMark,
  "Congreso de la República": CongresoMark,
  SUNAT: SunatMark,
  "Tribunal Fiscal": TribunalFiscalMark,
  INDECOPI: IndecopiMark,
  OSCE: OsceMark,
  OECE: OeceMark,
  SMV: SmvMark,
  SBS: SbsMark,
  SUNARP: SunarpMark,
  SUNAFIL: SunafilMark,
  OEFA: OefaMark,
  ANPD: AnpdMark,
  MINJUSDH: MinjusdhMark,
  Contraloría: ContraloriaMark,
  "Defensoría del Pueblo": DefensoriaMark,
  JNE: JneMark,
  BCRP: BcrpMark,
};

/** Siglas con emblema propio. El test comprueba que cubren el directorio destacado. */
export const ENTITY_LOGO_KEYS = Object.keys(MARKS);

/**
 * Emblema editorial de una entidad del directorio jurídico peruano.
 * Es una referencia visual temática: no reproduce el logotipo oficial ni implica integración.
 */
export function EntityLogoMark({ short, className }: { short: string } & MarkProps) {
  const Mark = MARKS[short];
  return (
    <span className={cn("entity-mark inline-flex shrink-0 text-[var(--p-ink-3)]", className)} title={short}>
      {Mark ? <Mark /> : <FallbackMark short={short} />}
    </span>
  );
}
