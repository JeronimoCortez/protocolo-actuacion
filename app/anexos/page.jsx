import Header from "../components/Header";
import PageHeroBand from "../components/PageHeroBand";
import FloatingEmergencyFab from "../components/FloatingEmergencyFab";
import AnexosList from "../components/anexos/AnexosList";
import { anexos } from "../data/anexos";
import { navItems } from "../data/home";

export const metadata = {
  title: "Anexos - Protocolo de Actuación Escolar",
};

export default function AnexosPage() {
  return (
    <>
      <Header navItems={navItems} />
      {/* Mobile: 120px abajo para que "Volver arriba" y Emergencia no tapen la última tarjeta */}
      <main id="anexos-main" className="w-full bg-ds-navy-50 pb-[120px] md:pb-12">
        <PageHeroBand
          breadcrumbs={[{ label: "Anexos" }]}
          title="Anexos"
          description="Documentos complementarios del Protocolo de Actuación."
        />

        <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 md:px-10 xl:px-20">
          <section aria-labelledby="anexos-lista-titulo">
            <div className="mb-4 md:mb-5">
              <h2 id="anexos-lista-titulo" className="text-xl font-bold leading-7 text-ds-navy-900">
                {anexos.length} anexos disponibles
              </h2>
            </div>

            <AnexosList anexos={anexos} />
          </section>
        </div>

        <FloatingEmergencyFab showBackToTop />
      </main>
    </>
  );
}
