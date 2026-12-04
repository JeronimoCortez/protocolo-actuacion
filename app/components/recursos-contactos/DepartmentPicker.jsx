import { MapPin } from "lucide-react";

// Estado "Por departamento" sin elegir: grilla de departamentos con su conteo (2 columnas mobile, 6 desktop).
export default function DepartmentPicker({ options, onPick }) {
  return (
    <section
      aria-labelledby="elegir-departamento-titulo"
      className="rounded-lg border border-ds-n-200 bg-white p-4 md:p-6"
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ds-navy-100 text-ds-navy-900"
        >
          <MapPin size={24} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2 id="elegir-departamento-titulo" className="text-lg font-bold leading-6 text-ds-navy-900 md:text-xl md:leading-7">
            Elegí un departamento <span className="font-normal md:font-bold">para ver sus contactos</span>
          </h2>
          <p className="mt-1 hidden text-[15px] leading-[22px] text-ds-n-700 md:block">
            También podés usar el selector de arriba o buscar por nombre en todos los contactos.
          </p>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {options.map((option) => (
          <li key={option.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onPick(option.id)}
              aria-label={`${option.label}, ${option.count} contacto${option.count === 1 ? "" : "s"}`}
              className="flex h-12 w-full items-center justify-between gap-2 rounded-md border-[1.5px] border-ds-n-300 bg-white px-3.5 text-left text-[15px] font-bold leading-5 text-ds-navy-900 transition-colors hover:border-ds-navy-900 hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none active:bg-ds-navy-100 motion-reduce:transition-none"
            >
              <span className="min-w-0 truncate">{option.label}</span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-ds-n-600">{option.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
