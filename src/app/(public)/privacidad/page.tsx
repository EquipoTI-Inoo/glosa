import Link from "next/link";
import { Container, PageHero } from "@/components/public/blocks";
import { pageMetadata } from "@/lib/seo/site";

const PATH = "/privacidad";

export const metadata = pageMetadata({
  title: "Política de privacidad | LexIA",
  description: "Aviso de privacidad de LexIA conforme a la Ley N.º 29733 de Protección de Datos Personales.",
  path: PATH,
});

export default function PrivacidadPage() {
  return (
    <>
      <PageHero eyebrow="Aviso de privacidad" crumbs={[{ name: "Política de privacidad", path: PATH }]} title="Política de privacidad" />
      <section className="pub-bg py-14 lg:py-16">
        <Container className="max-w-3xl">
          <div className="pub-card p-6 sm:p-10">
        <p className="mt-3 text-[15.5px] leading-[1.75] pub-ink-2">
          LexIA es la plataforma de inteligencia jurídica disponible en glosa.inoo.pe. Este aviso explica cómo se tratan
          los datos personales, de acuerdo con la Ley N.º 29733, Ley de Protección de Datos Personales, y su reglamento.
        </p>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">1. Datos que se tratan</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            Datos de cuenta de los usuarios del estudio (nombre, correo y perfil), datos de los expedientes, clientes y
            documentos que el estudio carga, y los datos que una persona escribe en el formulario de solicitud de
            demostración (nombre, estudio, correo y mensaje).
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">2. Finalidad</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            Prestar el servicio de asistencia jurídica, gestionar el acceso de cada estudio, atender solicitudes de
            demostración y mantener la seguridad de la plataforma. Los documentos del estudio se usan para asistir a su
            equipo y no para entrenar modelos públicos.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">3. Confidencialidad y secreto profesional</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            La información de los expedientes está sujeta a reserva profesional. El acceso se limita a las cuentas
            autorizadas del estudio, con separación por estudio y permisos por perfil.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">4. Derechos ARCO</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            El titular puede solicitar el acceso, la rectificación, la cancelación y la oposición al tratamiento de sus
            datos personales, así como revocar su consentimiento, conforme a la Ley N.º 29733. La solicitud puede
            presentarse mediante el <Link href="/demo" className="pub-link">formulario de solicitud de demostración</Link>, indicando el derecho que se ejerce.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">5. Conservación y seguridad</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            Los datos se conservan mientras sean necesarios para la finalidad informada o mientras lo exija una obligación
            legal. Se aplican medidas razonables de seguridad, como autenticación, control de acceso y registro de sesión.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">6. Responsable</h2>
          <p className="text-[15.5px] leading-[1.75] pub-ink-2">
            El responsable del tratamiento es el titular de la plataforma LexIA, con domicilio en Lima, Perú. Las
            consultas sobre privacidad se reciben a través del formulario <Link href="/demo" className="pub-link">«Solicitar demostración»</Link>.
          </p>
        </section>
          </div>
          <p className="mt-8 text-[14.5px] pub-ink-2">
            Más información en <Link href="/seguridad" className="pub-link">seguridad y reserva profesional</Link> o{" "}
            <Link href="/" className="pub-link">vuelve a LexIA</Link>.
          </p>
        </Container>
      </section>
    </>
  );
}
