import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "Política de privacidad · LexIA",
  description: "Aviso de privacidad de LexIA conforme a la Ley N.º 29733 de Protección de Datos Personales.",
};

export default function PrivacidadPage() {
  return (
    <div className="min-h-dvh bg-[#F6F1EC] text-[#1B1626]">
      <header className="border-b border-[#E4DCD3] bg-[#120E1B] px-4 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <Link href="/" aria-label="LexIA, inicio">
            <Logo force="light" />
          </Link>
          <Link href="/" className="text-sm text-white/80 hover:text-white">
            Volver al inicio
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B2BC4]">Aviso de privacidad</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">Política de privacidad</h1>
        <p className="mt-3 text-sm leading-6 text-[#4A4356]">
          LexIA es la plataforma de inteligencia jurídica disponible en glosa.inoo.pe. Este aviso explica cómo se tratan
          los datos personales, de acuerdo con la Ley N.º 29733, Ley de Protección de Datos Personales, y su reglamento.
        </p>

        <section className="mt-8 space-y-3">
          <h2 className="font-display text-xl font-bold">1. Datos que se tratan</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            Datos de cuenta de los usuarios del estudio (nombre, correo y perfil), datos de los expedientes, clientes y
            documentos que el estudio carga, y los datos que una persona escribe en el formulario de solicitud de
            demostración (nombre, estudio, correo y mensaje).
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-xl font-bold">2. Finalidad</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            Prestar el servicio de asistencia jurídica, gestionar el acceso de cada estudio, atender solicitudes de
            demostración y mantener la seguridad de la plataforma. Los documentos del estudio se usan para asistir a su
            equipo y no para entrenar modelos públicos.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-xl font-bold">3. Confidencialidad y secreto profesional</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            La información de los expedientes está sujeta a reserva profesional. El acceso se limita a las cuentas
            autorizadas del estudio, con separación por estudio y permisos por perfil.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-xl font-bold">4. Derechos ARCO</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            El titular puede solicitar el acceso, la rectificación, la cancelación y la oposición al tratamiento de sus
            datos personales, así como revocar su consentimiento, conforme a la Ley N.º 29733. La solicitud puede
            presentarse mediante el formulario de demostración de la página de inicio, indicando el derecho que se ejerce.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-xl font-bold">5. Conservación y seguridad</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            Los datos se conservan mientras sean necesarios para la finalidad informada o mientras lo exija una obligación
            legal. Se aplican medidas razonables de seguridad, como autenticación, control de acceso y registro de sesión.
          </p>
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="font-display text-xl font-bold">6. Responsable</h2>
          <p className="text-sm leading-6 text-[#4A4356]">
            El responsable del tratamiento es el titular de la plataforma LexIA, con domicilio en Lima, Perú. Las
            consultas sobre privacidad se reciben a través del formulario «Solicitar demostración» en la página de inicio.
          </p>
        </section>

        <p className="mt-10 text-sm">
          <Link href="/" className="font-medium text-[#5B2BC4] underline underline-offset-2">
            Volver a LexIA
          </Link>
        </p>
      </main>
    </div>
  );
}
