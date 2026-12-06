import Breadcrumbs from "./Breadcrumbs";

// Banda navy del título, compartida por Protocolos, Marco Teórico y Recursos y contactos.
// El alto sale de --hero-band-h y la fila del título de --hero-title-row-h (globals.css); el bloque de
// título y descripción se centra verticalmente en el espacio que queda debajo de las migas.
// `accentColor` agrega la línea superior de 6px (páginas por eje).
export default function PageHeroBand({ id, breadcrumbs, mark, kicker, title, description, accentColor, className = "" }) {
  return (
    <section
      id={id}
      className={`flex min-h-[var(--hero-band-h)] flex-col bg-ds-navy-900 ${accentColor ? "border-t-[6px]" : ""} ${className}`}
      style={accentColor ? { borderTopColor: accentColor } : undefined}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 md:px-10 md:py-6 xl:px-20">
        <Breadcrumbs items={breadcrumbs} />
        <div className="flex flex-1 flex-col justify-center pt-4 md:pt-[18px]">
          <div className="flex min-h-[var(--hero-title-row-h)] items-center gap-3 md:gap-5">
            {mark}
            <div className="min-w-0">
              {kicker ? (
                <p className="mb-1 text-[13px] font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-300">{kicker}</p>
              ) : null}
              <h1 className="break-words text-[28px] font-bold leading-8 tracking-normal text-white md:text-4xl md:leading-10">
                {title}
              </h1>
            </div>
          </div>
          {description ? (
            <p className="mt-2 max-w-[110ch] text-base leading-6 text-ds-n-200 md:mt-2.5 md:text-[17px] md:leading-[26px]">
              {description}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
