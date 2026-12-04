import { BookOpenText, Clock, ListOrdered, Scale } from "lucide-react";
import Breadcrumbs from "../Breadcrumbs";
import { SECTION_COLORS } from "../brandIcons";

// Cuadrado del Marco Teórico (color "bibliografía" del sistema de iconos); `small` para la barra compacta
export function MarcoTeoricoMark({ small = false }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center text-ds-navy-900 ${
        small ? "h-8 w-8 rounded-md" : "h-12 w-12 rounded-lg md:h-16 md:w-16"
      }`}
      style={{ backgroundColor: SECTION_COLORS.orange }}
    >
      <BookOpenText className={small ? "h-5 w-5" : "h-7 w-7 md:h-9 md:w-9"} strokeWidth={2.2} />
    </span>
  );
}

function StatChip({ icon: Icon, children }) {
  return (
    <li className="inline-flex min-h-[30px] items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--ds-navy-800)_80%,transparent)] px-3.5 py-1 text-sm font-semibold leading-5 text-white ring-1 ring-inset ring-white/10">
      <Icon size={16} strokeWidth={2} aria-hidden="true" className="text-ds-n-200" />
      {children}
    </li>
  );
}

// Banda navy del título, igual a la de Protocolos. `accentColor` agrega la línea superior de 6px (páginas por eje).
export default function DocumentBand({ id, breadcrumbs, mark, kicker, title, description, stats, accentColor }) {
  return (
    <section
      id={id}
      className={`bg-ds-navy-900 print:hidden ${accentColor ? "border-t-[6px]" : ""}`}
      style={accentColor ? { borderTopColor: accentColor } : undefined}
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-6 pt-5 md:px-10 md:pb-5 md:pt-6 xl:px-20">
        <Breadcrumbs items={breadcrumbs} />
        <div className="mt-4 flex items-center gap-3 md:mt-[22px] md:gap-5">
          {mark}
          <div className="min-w-0">
            {kicker ? (
              <p className="mb-1 text-[13px] font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-300">{kicker}</p>
            ) : null}
            <h1 className="break-words text-[28px] font-bold leading-8 tracking-normal text-white md:text-[36px] md:leading-10">
              {title}
            </h1>
          </div>
        </div>
        {description ? (
          <p className="mt-3 max-w-[110ch] text-base leading-6 text-ds-n-200 md:mt-4 md:text-[17px] md:leading-[26px]">
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
