import Link from "next/link";
import { Building2, Eye, FileLock2, KeyRound, ShieldCheck, UserCog } from "lucide-react";
import { BlogCard } from "@/components/public/BlogCard";
import { Container, CtaFinal, DirectAnswer, FaqSection, HeroCtas, PageHero } from "@/components/public/blocks";
import { getPost } from "@/lib/blog/posts";
import type { BlogPost } from "@/lib/blog/types";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/seguridad";

export const metadata = pageMetadata({
  title: "Seguridad, reserva profesional y Ley 29733 | LexIA",
  description:
    "Cómo protege LexIA la información del estudio: acceso con cuenta, separación por estudio y perfil, y tratamiento orientado a la Ley N.º 29733 y la reserva.",
  path: PATH,
});

const SUMMARY = [
  { icon: KeyRound, title: "Acceso con cuenta", text: "Solo las cuentas autorizadas del estudio ingresan a la plataforma, con registro de sesión." },
  { icon: Building2, title: "Separación por estudio", text: "La información de cada estudio se mantiene separada de la de otros estudios." },
  { icon: UserCog, title: "Permisos por perfil", text: "Cada miembro del equipo ve y hace lo que su perfil permite." },
];

const FAQ = [
  {
    q: "¿LexIA usa los documentos de mi estudio para entrenar modelos?",
    a: "No para entrenar modelos públicos. Según la política de privacidad de LexIA, los documentos del estudio se usan para asistir a su equipo y no para entrenar modelos públicos. La información se trata con la finalidad de prestar el servicio, gestionar el acceso de cada estudio y mantener la seguridad de la plataforma.",
  },
  {
    q: "¿Quién puede ver los expedientes dentro del estudio?",
    a: "Solo las cuentas autorizadas del estudio, según su perfil. Socios, abogados y practicantes tienen permisos distintos, y la información de un estudio nunca se mezcla con la de otro. El acceso requiere iniciar sesión con una cuenta y la plataforma mantiene un registro de las sesiones abiertas.",
  },
  {
    q: "¿Cómo ejerzo mis derechos ARCO frente a LexIA?",
    a: "Puedes solicitar el acceso, la rectificación, la cancelación o la oposición al tratamiento de tus datos personales, así como revocar tu consentimiento, conforme a la Ley N.º 29733. La solicitud se presenta mediante el formulario de demostración, indicando el derecho que ejerces, como explica la política de privacidad.",
  },
  {
    q: "¿Alexia puede enviar documentos fuera del estudio por su cuenta?",
    a: "No. Alexia propone y el abogado decide: los cambios se presentan como propuestas que alguien del equipo debe aprobar, y ningún documento sale del estudio sin revisión humana. Los agentes de Equipo IA también operan con el nivel de autonomía que el estudio define, por ejemplo, solo observar y avisar.",
  },
];

export default function SeguridadPage() {
  const posts = ["ley-29733-ia-estudios-juridicos", "inteligencia-artificial-para-abogados-peru"].map(getPost).filter((p): p is BlogPost => Boolean(p));
  return (
    <>
      <PageHero
        eyebrow="Seguridad"
        crumbs={[{ name: "Seguridad", path: PATH }]}
        title={
          <>
            Seguridad y reserva profesional en el <span className="v6-grad">uso de IA jurídica</span>
          </>
        }
        lead={
          <p>
            LexIA, plataforma de inteligencia jurídica para estudios en Perú, protege la información del estudio con acceso por cuenta,
            separación por estudio y por perfil, y un tratamiento de datos orientado a la Ley N.º 29733 y al secreto profesional.
          </p>
        }
        photo="/fotos/reunion-ventana.jpg"
      >
        <HeroCtas secondary={{ href: "/privacidad", label: "Política de privacidad" }} />
      </PageHero>

      <section className="pub-bg py-16 lg:py-20">
        <Container>
          <ul className="grid gap-4 md:grid-cols-3">
            {SUMMARY.map((s) => (
              <li key={s.title} className="pub-card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-[12px] pub-chip"><s.icon size={20} aria-hidden="true" /></span>
                <h2 className="mt-4 font-display text-[19px] font-extrabold tracking-[-0.02em]">{s.title}</h2>
                <p className="mt-2 text-[14.5px] leading-[1.65] pub-ink-2">{s.text}</p>
              </li>
            ))}
          </ul>

          <div className="mx-auto mt-16 max-w-[820px]">
            <DirectAnswer
              question="¿Es seguro usar IA con los expedientes de mis clientes?"
              answer="Puede serlo si la herramienta limita el acceso, separa la información y no reutiliza los documentos. En LexIA, el acceso requiere cuenta del estudio, los expedientes se separan por estudio y por perfil, los documentos se usan para asistir al equipo y no para entrenar modelos públicos, y toda propuesta pasa por revisión humana."
            />

            <div className="mt-14 space-y-12">
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Acceso con cuenta y separación por estudio</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  Para entrar a LexIA se necesita una cuenta autorizada por el estudio. La información de expedientes, clientes y documentos se
                  mantiene separada por estudio, de modo que un estudio no puede ver la información de otro. La plataforma aplica autenticación,
                  control de acceso y registro de sesión.
                </p>
              </div>
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Permisos por perfil</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  Dentro de cada estudio, los permisos dependen del perfil: administración, socios, abogados y practicantes. Así cada persona
                  accede solo a lo que necesita para su trabajo y las acciones sensibles quedan reservadas a quien corresponde.
                </p>
              </div>
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Ley N.º 29733 y derechos ARCO</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  El tratamiento de datos personales se orienta a la Ley N.º 29733, Ley de Protección de Datos Personales, y a su reglamento. Los
                  titulares pueden ejercer sus derechos de acceso, rectificación, cancelación y oposición (ARCO) y revocar su consentimiento, como
                  detalla la <Link href="/privacidad" className="pub-link">política de privacidad</Link>. Para profundizar, lee la guía sobre la{" "}
                  <Link href="/blog/ley-29733-ia-estudios-juridicos" className="pub-link">Ley 29733 e IA en estudios jurídicos</Link>.
                </p>
              </div>
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">
                  Uso de los documentos del estudio (no entrenamiento de modelos públicos, según la política de privacidad)
                </h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  Los documentos que el estudio carga se usan para asistir a su equipo: responder consultas, revisar contratos, preparar borradores
                  y organizar expedientes. Según la política de privacidad, no se usan para entrenar modelos públicos. La información de los
                  expedientes está sujeta a reserva profesional.
                </p>
              </div>
              <div data-reveal>
                <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Supervisión humana</h2>
                <p className="mt-3 text-[16px] leading-[1.75] pub-ink-2">
                  Alexia propone y el abogado decide. Cada cambio se presenta como propuesta, cada afirmación lleva su cita y ningún documento sale
                  del estudio sin revisión humana. Los agentes de Equipo IA trabajan con el nivel de autonomía que el estudio define.
                </p>
                <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    { icon: Eye, t: "Citas a la vista" },
                    { icon: ShieldCheck, t: "Aprobación por cambio" },
                    { icon: FileLock2, t: "Reserva profesional" },
                  ].map((i) => (
                    <li key={i.t} className="pub-card flex items-center gap-3 px-4 py-3 text-[14.5px] font-semibold">
                      <i.icon size={18} className="pub-accent" aria-hidden="true" /> {i.t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="pub-bg pb-16">
        <Container>
          <h2 className="font-display text-[24px] font-extrabold tracking-[-0.03em]">Guías relacionadas</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {posts.map((p) => (
              <li key={p.slug}><BlogCard post={p} /></li>
            ))}
          </ul>
        </Container>
      </section>

      <FaqSection title="Preguntas frecuentes sobre seguridad y confidencialidad" faqs={FAQ} path={PATH} />
      <CtaFinal />
    </>
  );
}
