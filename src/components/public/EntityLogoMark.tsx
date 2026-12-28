import { cn } from "@/lib/cn";

type LogoSpec = {
  src: string;
  width: number;
  height: number;
  stripHeight: number;
  needsLabel?: boolean;
};

const LOGOS: Record<string, LogoSpec> = {
  "Poder Judicial": { src: "/logos/entidades/poder-judicial.png", width: 180, height: 140, stripHeight: 48 },
  "Tribunal Constitucional": { src: "/logos/entidades/tribunal-constitucional.png", width: 420, height: 63, stripHeight: 32 },
  "Corte Suprema": { src: "/logos/entidades/corte-suprema.png", width: 180, height: 140, stripHeight: 48, needsLabel: true },
  "Congreso de la República": { src: "/logos/entidades/congreso-de-la-republica.png", width: 136, height: 140, stripHeight: 50 },
  SUNAT: { src: "/logos/entidades/sunat.svg", width: 1116, height: 300, stripHeight: 34 },
  "Tribunal Fiscal": { src: "/logos/entidades/tribunal-fiscal.png", width: 420, height: 85, stripHeight: 36, needsLabel: true },
  INDECOPI: { src: "/logos/entidades/indecopi.png", width: 420, height: 121, stripHeight: 40 },
  OSCE: { src: "/logos/entidades/osce.png", width: 420, height: 100, stripHeight: 38 },
  OECE: { src: "/logos/entidades/oece.png", width: 420, height: 76, stripHeight: 34 },
  SMV: { src: "/logos/entidades/smv.png", width: 145, height: 78, stripHeight: 40 },
  SBS: { src: "/logos/entidades/sbs.svg", width: 240, height: 65, stripHeight: 34 },
  SUNARP: { src: "/logos/entidades/sunarp.png", width: 249, height: 140, stripHeight: 46 },
  SUNAFIL: { src: "/logos/entidades/sunafil.png", width: 270, height: 67, stripHeight: 34 },
  OEFA: { src: "/logos/entidades/oefa.png", width: 183, height: 66, stripHeight: 36 },
  ANPD: { src: "/logos/entidades/anpd.png", width: 420, height: 83, stripHeight: 34, needsLabel: true },
  MINJUSDH: { src: "/logos/entidades/minjusdh.png", width: 420, height: 83, stripHeight: 34 },
  Contraloría: { src: "/logos/entidades/contraloria.png", width: 420, height: 67, stripHeight: 32 },
  "Defensoría del Pueblo": { src: "/logos/entidades/defensoria-del-pueblo.png", width: 410, height: 140, stripHeight: 42 },
  JNE: { src: "/logos/entidades/jne.png", width: 148, height: 140, stripHeight: 50 },
  BCRP: { src: "/logos/entidades/bcrp.png", width: 132, height: 140, stripHeight: 50 },
};

/** Siglas con logotipo oficial. El test comprueba que cubren el directorio destacado. */
export const ENTITY_LOGO_KEYS = Object.keys(LOGOS);

export function entityLogoNeedsLabel(short: string): boolean {
  return LOGOS[short]?.needsLabel === true;
}

/**
 * Logotipo oficial de una entidad del directorio jurídico peruano.
 * Por defecto se muestra en escala de grises; el color real aparece al pasar el cursor.
 */
export function EntityLogoMark({
  short,
  size,
  decorative,
  className,
}: {
  short: string;
  size?: "chip";
  decorative?: boolean;
  className?: string;
}) {
  const logo = LOGOS[short];
  if (!logo) return null;

  const h = size === "chip" ? Math.min(logo.stripHeight, 26) : logo.stripHeight;
  const maxW = size === "chip" ? 72 : 170;

  return (
    <span
      className={cn(
        "entity-mark entity-logo inline-flex shrink-0 items-center justify-center bg-transparent",
        size === "chip" ? "rounded-[6px] px-0.5 py-0.5" : "rounded-[8px] px-0.5 py-0.5",
        className,
      )}
      title={short}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        alt={decorative ? "" : `Logotipo de ${short}`}
        width={logo.width}
        height={logo.height}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="w-auto object-contain grayscale opacity-70 transition-all duration-300 group-hover:grayscale-0 group-hover:opacity-100 dark:opacity-75 dark:group-hover:opacity-100"
        style={{ height: h, maxWidth: maxW }}
      />
    </span>
  );
}
