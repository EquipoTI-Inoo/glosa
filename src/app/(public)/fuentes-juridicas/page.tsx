import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DirectorySearch } from "@/components/public/DirectorySearch";
import { FeatureMockup } from "@/components/public/FeatureMockup";
import { Container, CtaFinal, DirectAnswer, FaqSection, HeroCtas, PageHero } from "@/components/public/blocks";
import { DIRECTORY_COUNT, DIRECTORY_COUNT_LABEL } from "@/lib/public/content";
import { ALPHABET, foldSource, legalSources, MOST_SEARCHED, SOURCE_ALIASES, sourceByName } from "@/lib/sources/catalog";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/fuentes-juridicas";

export const metadata = pageMetadata({
  title: "Fuentes jurídicas verificables en cada cita | LexIA",
  description:
    "Cada observación de Alexia muestra su origen exacto: pulsa la cita y revisa el fragmento literal del documento o norma antes de llevarlo a tu escrito.",
  path: PATH,
});

const FAQ = [
  {
    q: "¿El directorio de fuentes significa que LexIA está integrada con esas entidades?",
    a: "No. El directorio reúne 2,295 nombres de entidades peruanas, como el Poder Judicial, el Tribunal Constitucional o SUNAT, como referencia temática para orientar búsquedas y clasificar fuentes. No implica integración con sus sistemas ni acceso a sus bases de datos. Las normas y resoluciones se verifican siempre en el portal oficial de cada entidad.",
  },
  {
    q: "¿Qué muestra el panel de fuentes de Alexia?",
    a: "El panel de fuentes muestra, para cada cita numerada, el título del documento o la norma, su ubicación exacta —página, cláusula, artículo o fundamento— y el fragmento literal que sustenta la afirmación. Así comparas en segundos lo que dice la respuesta de Alexia con lo que dice el texto original del expediente.",
  },
  {
    q: "¿Dónde verifico una norma o una sentencia citada?",
    a: "Las normas se verifican en el Sistema Peruano de Información Jurídica (SPIJ) o en el portal del Congreso de la República. La jurisprudencia, en los portales oficiales del Poder Judicial y del Tribunal Constitucional. Para resoluciones administrativas, consulta la plataforma gob.pe o el portal de la entidad emisora correspondiente.",
  },
];

const OFFICIAL = [
  { name: "Sistema Peruano de Información Jurídica (SPIJ)", href: "https://spij.minjus.gob.pe" },
  { name: "Congreso de la República", href: "https://www.congreso.gob.pe" },
  { name: "Poder Judicial", href: "https://www.pj.gob.pe" },
  { name: "Tribunal Constitucional", href: "https://www.tc.gob.pe" },
  { name: "Plataforma del Estado Peruano", href: "https://www.gob.pe" },
];

export default function FuentesJuridicasPage() {
  const groups = ALPHABET.map((letter) => ({ letter, items: legalSources.filter((s) => s.letter === letter) })).filter((g) => g.items.length);
  return (
    <>
      <PageHero
        eyebrow="Fuentes jurídicas"
        crumbs={[{ name: "Fuentes jurídicas", path: PATH }]}
        title={
          <>
            Fuentes jurídicas verificables: <span className="v6-grad">cada cita enlazada a su origen</span>
          </>
        }
        lead={
          <p>
            Cada observación de Alexia muestra su origen exacto. Además, LexIA ofrece un directorio de {DIRECTORY_COUNT_LABEL} entidades peruanas
            como referencia para orientar tus búsquedas.
          </p>
        }
        aside={<FeatureMockup kind="alexia" />}
      >
        <HeroCtas secondary={{ href: "#directorio", label: "Explorar el directorio" }} />
      </PageHero>

      <section className="pub-bg py-16 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <DirectAnswer
              question="¿Cómo verifica LexIA el origen de cada cita?"
              answer="LexIA numera cada afirmación relevante de Alexia con marcadores [1], [2] y [3] enlazados al pasaje literal del documento, del expediente o de la ficha normativa. Al pulsar la cita, el panel de fuentes muestra el fragmento y su ubicación exacta, para que el abogado lo compare y lo contraste en la fuente oficial."
            />
            <div className="mt-12 space-y-10">
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Lectura anclada al expediente</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  Alexia responde a partir de los documentos del caso que tienes abierto: contratos, escritos, resoluciones y notas. Por eso sus
                  citas apuntan a una página o cláusula concreta y no a conocimiento general.
                </p>
              </div>
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Panel de fuentes con el fragmento literal</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  El panel lateral reúne todas las citas de la respuesta con su título, ubicación y el texto literal. Separa con claridad lo que
                  dice la fuente de lo que concluye Alexia. Aprende a usarlo en la guía{" "}
                  <Link href="/blog/como-verificar-citas-ia-juridica" className="pub-link">cómo verificar las citas de una IA jurídica</Link>.
                </p>
              </div>
            </div>
          </div>
          <aside className="pub-card h-fit p-6 lg:sticky lg:top-28" aria-labelledby="fuente-oficial">
            <h2 id="fuente-oficial" className="font-display text-[22px] font-extrabold tracking-[-0.03em]">Contrasta siempre con la fuente oficial</h2>
            <p className="mt-3 text-[15px] leading-[1.7] pub-ink-2">
              El corpus de jurisprudencia y normas del MVP de LexIA es de demostración. Antes de citar, verifica número, órgano, fecha, texto y
              vigencia en el portal oficial:
            </p>
            <ul className="mt-4 space-y-2">
              {OFFICIAL.map((o) => (
                <li key={o.href}>
                  <a href={o.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-[10px] border pub-line px-3 py-2 text-[14.5px] font-semibold hover:bg-[var(--p-lav)]">
                    {o.name} <ExternalLink size={14} aria-hidden="true" className="shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </Container>
      </section>

      <section id="directorio" className="pub-lav scroll-mt-20 py-16 lg:py-20">
        <Container>
          <div className="max-w-[760px]">
            <p className="v6-eyebrow">Directorio</p>
            <h2 className="pub-h2 mt-4">Entidades y fuentes de referencia</h2>
            <p className="mt-4 text-[16px] leading-[1.75] pub-ink-2">
              El directorio de LexIA reúne <strong className="pub-ink">{DIRECTORY_COUNT_LABEL} entidades peruanas</strong> —poderes del Estado,
              tribunales, organismos reguladores, ministerios, gobiernos regionales, municipalidades y universidades— como referencia temática.
              No implica integración con sus sistemas ni cobertura de sus documentos.
            </p>
          </div>

          <h3 className="mt-10 font-display text-[18px] font-extrabold">Entidades más consultadas</h3>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {MOST_SEARCHED.map((m) => {
              const src = sourceByName.get(m.name);
              return (
                <li key={m.name} className="pub-card flex items-center justify-between gap-2 px-4 py-3">
                  <span className="text-[14.5px] font-semibold leading-snug">{m.label}</span>
                  {src?.officialUrl && (
                    <a href={src.officialUrl} target="_blank" rel="noopener noreferrer" aria-label={`Portal oficial de ${m.label}`} className="shrink-0 pub-accent">
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-12 grid gap-8 lg:grid-cols-[320px_1fr]">
            <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
              <DirectorySearch targetId="directorio-lista" total={DIRECTORY_COUNT} />
              <nav aria-label="Índice alfabético">
                <p className="font-display text-[14px] font-bold">Índice A–Z</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {ALPHABET.map((l) => {
                    const has = groups.some((g) => g.letter === l);
                    return (
                      <li key={l}>
                        {has ? (
                          <a href={`#letra-${l}`} className="grid h-9 w-9 place-items-center rounded-[9px] border pub-line bg-[var(--p-card)] font-display text-[14px] font-bold hover:bg-[#6D3BE6] hover:text-white">{l}</a>
                        ) : (
                          <span className="grid h-9 w-9 place-items-center rounded-[9px] font-display text-[14px] font-bold opacity-35" aria-hidden="true">{l}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
            <div id="directorio-lista" className="pub-card max-h-[900px] overflow-y-auto p-5 sm:p-6" tabIndex={0} aria-label="Directorio alfabético de entidades">
              {groups.map((g) => (
                <section key={g.letter} id={`letra-${g.letter}`} data-letter-group className="scroll-mt-4 border-b pub-line pb-6 pt-2 last:border-0">
                  <h3 className="font-display text-[22px] font-extrabold">
                    {g.letter} <span className="text-[13px] font-semibold pub-ink-3">· {g.items.length.toLocaleString("en-US")}</span>
                  </h3>
                  <ul className="mt-3 gap-x-6 sm:columns-2 xl:columns-3">
                    {g.items.map((s) => (
                      <li
                        key={s.id}
                        data-entity
                        data-search={foldSource(`${s.name} ${(SOURCE_ALIASES[s.name] ?? []).join(" ")}`)}
                        className="break-inside-avoid py-1 text-[14px] leading-[1.45] pub-ink-2"
                      >
                        {s.officialUrl ? (
                          <a href={s.officialUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{s.name}</a>
                        ) : (
                          s.name
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <FaqSection title="Preguntas frecuentes sobre fuentes" faqs={FAQ} path={PATH} />
      <CtaFinal />
    </>
  );
}
