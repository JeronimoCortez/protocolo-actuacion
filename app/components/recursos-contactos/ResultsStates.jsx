import { ArrowDown, RotateCcw, SearchX } from "lucide-react";

export const CONTACTS_PAGE_SIZE = 24;

// Esqueleto con el mismo alto que la tarjeta real (172px mobile / 140px desktop) para evitar saltos.
export function ContactCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-[172px] flex-col gap-3 rounded-lg border border-ds-n-200 bg-white p-4 md:h-[140px] md:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 shrink-0 rounded-lg bg-ds-n-200" />
        <span className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <span className="h-4 w-[85%] rounded bg-ds-n-200" />
          <span className="h-4 w-1/2 rounded bg-ds-n-200" />
        </span>
      </div>
      <div className="mt-auto flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:pl-[52px]">
        <span className="h-6 w-[140px] rounded bg-ds-n-200" />
        <span className="flex gap-2">
          <span className="h-11 flex-1 rounded-md bg-ds-n-200 md:w-28 md:flex-none" />
          <span className="h-11 w-11 rounded-md bg-ds-n-200" />
        </span>
      </div>
    </div>
  );
}

export function ContactGridSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-3 motion-safe:animate-pulse md:grid-cols-2 md:gap-6">
      {Array.from({ length: count }, (_, index) => (
        <ContactCardSkeleton key={index} />
      ))}
    </div>
  );
}

// Carga progresiva: contador, barra y botón "Mostrar N contactos más" (sin paginación).
export function LoadMore({ shown, total, onLoadMore }) {
  const remaining = total - shown;
  const next = Math.min(CONTACTS_PAGE_SIZE, remaining);
  const percent = total ? Math.round((shown / total) * 100) : 0;

  return (
    <div className="flex flex-col items-center gap-3 pt-2">
      <p className="text-[15px] font-bold leading-5 text-ds-navy-900">
        Mostrando {shown} de {total} contactos
      </p>
      <div aria-hidden="true" className="h-1.5 w-full max-w-[320px] overflow-hidden rounded-full bg-ds-n-200">
        <div className="h-full rounded-full bg-ds-navy-900" style={{ width: `${percent}%` }} />
      </div>
      {remaining > 0 ? (
        <button
          type="button"
          onClick={onLoadMore}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-5 text-[15px] font-bold text-white transition-colors hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none active:bg-ds-navy-950 motion-reduce:transition-none sm:w-auto"
        >
          <ArrowDown size={20} strokeWidth={2} aria-hidden="true" />
          Mostrar {next} contacto{next === 1 ? "" : "s"} más
        </button>
      ) : null}
    </div>
  );
}

const SUGGESTIONS = ["hospital", "salud mental", "discapacidad"];

// Sin resultados: qué se buscó, cómo seguir y botón para limpiar la búsqueda.
export function NoResults({ query, totalContacts, onClear, onSuggest }) {
  const hasQuery = Boolean(query);
  return (
    <div className="rounded-lg border-[1.5px] border-ds-n-300 bg-white p-5 md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-ds-navy-100 text-ds-navy-900 md:h-[72px] md:w-[72px]">
          <SearchX size={30} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-bold leading-7 text-ds-navy-900 md:text-2xl md:leading-8">
            {hasQuery ? `No encontramos contactos para “${query}”` : "No hay contactos para el filtro seleccionado"}
          </h3>
          <p className="mt-2 max-w-[70ch] text-base leading-6 text-ds-n-700">
            {hasQuery
              ? `Revisá la ortografía o probá con una palabra más general. La búsqueda recorre los ${totalContacts} contactos: datos de interés y todos los departamentos.`
              : "Probá con otro departamento o buscá por nombre, teléfono o dirección."}
          </p>
          {hasQuery && onSuggest ? (
            <div className="mt-5">
              <p id="sugerencias-busqueda" className="text-sm font-bold uppercase leading-5 tracking-[0.08em] text-ds-n-700">
                Probá con
              </p>
              <ul aria-labelledby="sugerencias-busqueda" className="mt-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => onSuggest(term)}
                      className="inline-flex h-11 items-center rounded-full border-[1.5px] border-ds-navy-900 bg-white px-4 text-[15px] font-semibold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {hasQuery ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-5 text-[15px] font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none md:min-w-[200px]"
          >
            <RotateCcw size={20} strokeWidth={2} aria-hidden="true" />
            Limpiar búsqueda
          </button>
        ) : null}
      </div>
    </div>
  );
}
