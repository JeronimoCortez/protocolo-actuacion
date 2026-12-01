import { ArrowRightLeft } from "lucide-react";
import { EjeIcon } from "../brandIcons";
import { getEjeTheme } from "./ejeTheme";

// Banda del eje seleccionado: panel claro con el icono + banda de color con el título.
export default function EjeBanner({ eje, title, onChangeEje }) {
  const theme = getEjeTheme(eje.numero);
  const eyebrow = `Eje ${eje.numero} · ${eje.nombre}`;

  return (
    <section
      aria-label={`Eje ${eje.numero}: ${eje.nombre}`}
      className="flex flex-col overflow-hidden rounded-lg md:flex-row"
      style={{ backgroundColor: theme.color, color: theme.on }}
    >
      <div
        className="flex items-center gap-3 px-4 py-3 md:w-36 md:shrink-0 md:justify-center md:p-0"
        style={{ backgroundColor: `color-mix(in srgb, ${theme.color} 22%, white)`, color: "var(--ds-navy-900)" }}
      >
        <EjeIcon numero={eje.numero} className="h-12 w-12 md:h-14 md:w-14" />
        <div className="min-w-0 md:hidden">
          <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-navy-900">Eje {eje.numero}</p>
          <p className="text-base font-bold leading-6 text-ds-navy-900">{eje.nombre}</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-6 md:py-6">
        <div className="min-w-0">
          <p className="hidden text-xs font-bold uppercase leading-4 tracking-[0.08em] md:block" style={{ color: theme.on }}>
            {eyebrow}
          </p>
          <h2 className="text-xl font-bold leading-7 md:mt-1 md:text-2xl md:leading-8" style={{ color: theme.on }}>
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onChangeEje}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border-2 px-4 text-sm font-bold transition-colors hover:bg-[color-mix(in_srgb,currentColor_12%,transparent)] focus-visible:shadow-ds-focus focus-visible:outline-none"
          style={{ borderColor: theme.on, color: theme.on }}
        >
          <ArrowRightLeft size={18} strokeWidth={2} aria-hidden="true" />
          Cambiar de eje
        </button>
      </div>
    </section>
  );
}
