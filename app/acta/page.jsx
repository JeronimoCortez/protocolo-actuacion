import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Header from "../components/Header";
import PageHeroBand from "../components/PageHeroBand";
import FloatingEmergencyFab from "../components/FloatingEmergencyFab";
import ActaModeloCard from "../components/acta/ActaModeloCard";
import { PRIMARY_BUTTON } from "../components/anexos/AnexoCard";
import { ACTA_MODELO, ACTA_SITUACIONES_INTRO as INTRO } from "../data/actaSituaciones";
import { navItems } from "../data/home";

export const metadata = {
  title: "Acta - Protocolo de Actuación Escolar",
  description: "Modelo de acta para registrar las situaciones emergentes abordadas en el Protocolo de Actuación.",
};

const TEXT = "text-base leading-6 text-ds-n-900 md:text-lg md:leading-7";

export default function ActaPage() {
  return (
    <>
      <Header navItems={navItems} />
      {/* Mobile: 120px abajo para que "Volver arriba" y Emergencia no tapen el final */}
      <main id="acta-main" className="w-full bg-ds-navy-50 pb-[120px] md:pb-12">
        <PageHeroBand
          breadcrumbs={[{ label: "Acta" }]}
          title="Acta"
          description="Modelo de acta para registrar las situaciones emergentes abordadas en el Protocolo."
        />

        <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 pt-6 md:px-10 xl:px-20">
          <section aria-labelledby="acta-intro-titulo" className="rounded-lg border border-ds-n-200 bg-white p-4 md:p-6 lg:p-8">
            <h2 id="acta-intro-titulo" className="text-xl font-bold leading-7 text-ds-navy-900 md:text-2xl md:leading-8">
              {INTRO.titulo}
            </h2>
            <div className="mt-4 max-w-[860px] space-y-4">
              <p className={TEXT}>{INTRO.parrafo}</p>
              <ul className={`${TEXT} list-disc space-y-1 pl-6 marker:text-ds-navy-900`}>
                {INTRO.ejes.map((eje) => (
                  <li key={eje}>{eje}</li>
                ))}
              </ul>
              <p className={TEXT}>{INTRO.notaAnexo}</p>
              <p className={TEXT}>{INTRO.notaParadero}</p>
              <div>
                <p className={`${TEXT} font-semibold text-ds-navy-900`}>{INTRO.enlace.texto}</p>
                <Link href={INTRO.enlace.href} className={`${PRIMARY_BUTTON} mt-3 w-full sm:w-auto`}>
                  {INTRO.enlace.label}
                  <ArrowRight size={20} strokeWidth={2} aria-hidden="true" />
                </Link>
                <p className="mt-3 text-sm leading-[22px] text-ds-n-700 md:text-base md:leading-6">{INTRO.enlace.ayuda}</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="acta-modelo-titulo">
            <h2 id="acta-modelo-titulo" className="mb-4 text-xl font-bold leading-7 text-ds-navy-900 md:mb-5">
              Modelo para descargar
            </h2>
            <ActaModeloCard modelo={ACTA_MODELO} />
          </section>
        </div>

        <FloatingEmergencyFab showBackToTop />
      </main>
    </>
  );
}
