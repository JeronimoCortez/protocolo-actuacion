import packageJson from "../../package.json";
import { contacts, navItems } from "../data/home";
import FooterNav from "./FooterNav";
import TabStripe from "./TabStripe";

const FOCUS_RING =
  "rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const BLOCK_TITLE = "text-[13px] font-bold uppercase leading-4 tracking-[0.12em] text-white";

const EMERGENCY_NUMBER = `inline-flex min-h-11 items-center text-[26px] font-bold leading-[34px] text-white md:min-h-0 md:text-[28px] ${FOCUS_RING}`;

const emergencyNumber = contacts.find((contact) => contact.number === "911")?.number ?? "911";
const daeNumber = contacts.find((contact) => contact.name === "DAE Central")?.number ?? "4231473";

export default function Footer() {
  // Componente de servidor: el año se calcula al generar la página, sin riesgo de diferencias de hidratación.
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-ds-navy-900 print:hidden">
      <TabStripe className="h-1.5" />

      {/* Zona segura: el padding inferior evita que el botón flotante de Acceso rápido tape el footer */}
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-[calc(120px+env(safe-area-inset-bottom))] md:px-10 md:pb-24 xl:px-20">
        <div className="grid gap-12 pt-10 md:min-h-[230px] md:grid-cols-[600fr_320fr_360fr] md:gap-0 md:pb-5 md:pt-14">
          <div className="md:pr-10">
            {/* Provisorio: el logo es para fondo claro; se aclara con filtros hasta tener la versión blanca */}
            <img className="h-10 w-auto brightness-0 invert md:h-11" src="/logo-dae.png" alt="Protocolo de Actuacion Escolar" />
            <p className="mt-6 max-w-[520px] text-base leading-6 text-ds-n-300 md:leading-[26px]">
              Protocolo de actuación ante situaciones emergentes en el ámbito escolar. Dirección de Acompañamiento Escolar,
              Mendoza.
            </p>
          </div>

          <div className="md:pr-6">
            <h2 className={`${BLOCK_TITLE} mb-2 md:mb-[9px]`}>Navegación</h2>
            <FooterNav navItems={navItems} />
          </div>

          <section aria-labelledby="footer-emergencias">
            <h2 id="footer-emergencias" className={BLOCK_TITLE}>
              Emergencias
            </h2>
            <p className="mt-[18px] text-sm leading-5 text-ds-n-300">Policía / Emergencia Médica</p>
            <a href={`tel:${emergencyNumber}`} aria-label={`Llamar al ${emergencyNumber}`} className={EMERGENCY_NUMBER}>
              {emergencyNumber}
            </a>
            <p className="mt-3 text-sm leading-5 text-ds-n-300">DAE Central · 8:00 a 17:00 hs</p>
            <a href={`tel:${daeNumber}`} aria-label={`Llamar a DAE Central al ${daeNumber}`} className={EMERGENCY_NUMBER}>
              {daeNumber}
            </a>
          </section>
        </div>

        <div className="mt-12 flex min-h-16 items-center justify-between gap-4 border-t border-ds-navy-700 py-4 text-sm leading-5 text-ds-n-300 md:mt-0">
          <p className="text-ds-n-300 md:hidden">
            © {year} DAE · Versión {packageJson.version}
          </p>
          <p className="hidden text-ds-n-300 md:block">© {year} Dirección de Acompañamiento Escolar · Protocolo de Actuación</p>
          <p className="hidden shrink-0 text-ds-n-300 md:block">Versión {packageJson.version}</p>
        </div>
      </div>
    </footer>
  );
}
