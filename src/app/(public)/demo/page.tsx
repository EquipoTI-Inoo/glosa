import { CalendarCheck2, FileSearch, KeyRound, MessagesSquare } from "lucide-react";
import { DemoRequestForm } from "@/components/public/DemoRequestForm";
import { Container, DirectAnswer, FaqSection, PageHero } from "@/components/public/blocks";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/demo";

export const metadata = pageMetadata({
  title: "Solicita una demostración de LexIA | LexIA",
  description:
    "Agenda una demostración de LexIA con tu equipo jurídico. Cuéntanos qué necesitas revisar y coordinamos el alcance, los accesos y la incorporación.",
  path: PATH,
});

const INCLUDES = [
  { icon: MessagesSquare, t: "Recorrido con Alexia", d: "Consultas sobre un expediente de ejemplo con citas [1] [2] [3] y panel de fuentes." },
  { icon: FileSearch, t: "Revisión de un contrato", d: "Hallazgos por severidad, redline y exportación a Word con un documento de ejemplo o anonimizado." },
  { icon: CalendarCheck2, t: "Expedientes y plazos", d: "Cómo se organizan casos, agenda, reuniones y el radar de plazos del estudio." },
  { icon: KeyRound, t: "Accesos y seguridad", d: "Perfiles del equipo, separación por estudio y tratamiento de datos." },
];

const FAQ = [
  {
    q: "¿Cuánto dura la demostración de LexIA?",
    a: "La duración se ajusta a lo que tu equipo quiera evaluar. Normalmente recorremos Alexia, la revisión de un contrato y la gestión de expedientes y plazos, y dejamos tiempo para preguntas. Si quieres profundizar en un módulo concreto, indícalo en el formulario y preparamos la sesión con ese enfoque.",
  },
  {
    q: "¿Puedo usar documentos reales en la demostración?",
    a: "Recomendamos usar documentos de ejemplo o anonimizados en la demostración, para proteger la información de tus clientes. Si quieres evaluar un tipo de contrato o expediente concreto, cuéntanos cuál es y preparamos un ejemplo similar, o te indicamos cómo anonimizar el documento antes de cargarlo.",
  },
  {
    q: "¿Qué pasa con los datos que envío en el formulario?",
    a: "Usamos tu nombre, estudio, correo, mensaje y, si los indicas, teléfono y tamaño del equipo solo para responder tu solicitud de demostración, conforme a la política de privacidad de LexIA y a la Ley N.º 29733. Puedes ejercer tus derechos de acceso, rectificación, cancelación y oposición en cualquier momento.",
  },
];

export default function DemoPage() {
  return (
    <>
      <PageHero
        eyebrow="Demostración"
        crumbs={[{ name: "Solicitar demostración", path: PATH }]}
        title={
          <>
            Solicita una demostración de <span className="v6-grad">LexIA para tu estudio</span>
          </>
        }
        lead={<p>Cuéntanos qué contratos, expedientes o consultas quieres trabajar y coordinamos una demostración con tu equipo jurídico.</p>}
      />

      <section className="pub-bg py-14 lg:py-20">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.05fr]">
          <div className="space-y-12">
            <DirectAnswer
              question="¿Cómo se contrata LexIA para un estudio o gerencia legal?"
              answer="Solicita una demostración desde el formulario de esta página: indica tu nombre, el estudio, tu correo y qué necesitas revisar. Coordinamos contigo el alcance, los accesos por equipo y la incorporación. La demostración se hace con documentos de ejemplo o anonimizados para que evalúes el flujo completo antes de decidir."
            />
            <div>
              <h2 className="font-display text-[26px] font-extrabold tracking-[-0.03em]">Qué incluye la demostración</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {INCLUDES.map((i) => (
                  <li key={i.t} className="pub-card p-4">
                    <i.icon size={19} className="pub-accent" aria-hidden="true" />
                    <h3 className="mt-2 font-display text-[16px] font-bold">{i.t}</h3>
                    <p className="mt-1 text-[14px] leading-[1.6] pub-ink-2">{i.d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div id="formulario" className="pub-card h-fit scroll-mt-28 p-5 sm:p-8 lg:sticky lg:top-28">
            <h2 className="font-display text-[24px] font-extrabold tracking-[-0.03em]">Formulario de solicitud</h2>
            <p className="mb-6 mt-2 text-[14.5px] leading-[1.6] pub-ink-2">Los campos con * son obligatorios. Te responderemos al correo que indiques.</p>
            <DemoRequestForm source="demo-page" tone="card" />
          </div>
        </Container>
      </section>

      <FaqSection title="Preguntas antes de la demo" faqs={FAQ} path={PATH} />
    </>
  );
}
