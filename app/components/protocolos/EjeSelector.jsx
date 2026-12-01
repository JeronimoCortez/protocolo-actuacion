"use client";

import { useState } from "react";
import { ChevronRight, Route, Search, TextSearch, X } from "lucide-react";
import { EjeIcon } from "../brandIcons";
import Sheet from "./Sheet";
import { getEjeTheme } from "./ejeTheme";

function SearchField({ id, value, onChange, placeholder, autoFocus = false }) {
  return (
    <div className="relative">
      <Search
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ds-n-600"
      />
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Buscar eje"
        autoFocus={autoFocus}
        autoComplete="off"
        className="h-12 w-full rounded-lg border-[1.5px] border-ds-n-300 bg-white pl-12 pr-11 text-base text-ds-n-900 placeholder:text-ds-n-600 focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus focus-visible:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Borrar búsqueda"
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ds-navy-900 hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

function EjeLabel({ numero, className = "" }) {
  const theme = getEjeTheme(numero);
  return (
    <span className={`flex items-center gap-2 text-xs font-bold uppercase leading-4 tracking-[0.08em] ${className}`} style={{ color: theme.label }}>
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: theme.label }} />
      Eje {numero}
    </span>
  );
}

function EjeCard({ eje, onSelect }) {
  const theme = getEjeTheme(eje.numero);
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(eje.id)}
        style={{ "--accent": theme.label }}
        className="flex h-full min-h-[120px] w-full items-center gap-4 rounded-lg border border-ds-n-200 bg-ds-navy-100 p-4 text-left transition-shadow duration-150 hover:shadow-ds-hover focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
      >
        <EjeIcon numero={eje.numero} className="h-14 w-14" />
        <span className="min-w-0">
          <EjeLabel numero={eje.numero} />
          <span className="mt-1 block text-base font-bold leading-[22px] text-ds-navy-900 md:text-[17px]">{eje.nombre}</span>
        </span>
      </button>
    </li>
  );
}

function MatchList({ matches, onSelectMatch }) {
  if (!matches.length) return null;
  return (
    <div className="mt-6">
      <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-ds-n-700">Coincidencias en títulos</h3>
      <ul className="mt-3 divide-y divide-ds-n-200 overflow-hidden rounded-lg border border-ds-n-200 bg-white">
        {matches.map((match) => (
          <li key={match.id}>
            <button
              type="button"
              onClick={() => onSelectMatch(match)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-ds-navy-50 focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)] focus-visible:outline-none"
            >
              <span className="min-w-0">
                <span className="block text-base font-semibold leading-6 text-ds-navy-900">{match.title}</span>
                <span className="block text-sm leading-5 text-ds-n-700">{match.subtitle}</span>
              </span>
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ds-navy-900" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EmptyState({ icon: Icon, title, hint, action = null }) {
  return (
    <div className="flex flex-col items-center rounded-lg border-[1.5px] border-dashed border-ds-n-300 bg-white px-6 py-10 text-center md:py-14" role="status">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ds-navy-100 text-ds-navy-900">
        <Icon size={28} strokeWidth={2} aria-hidden="true" />
      </span>
      <p className="mt-5 max-w-[34ch] text-lg font-bold leading-7 text-ds-navy-900 md:max-w-none md:text-xl">{title}</p>
      <p className="mt-2 max-w-[60ch] text-base leading-6 text-ds-n-700">{hint}</p>
      {action}
    </div>
  );
}

export default function EjeSelector({
  totalEjes,
  ejes,
  query,
  onQueryChange,
  matches,
  onSelectEje,
  onSelectMatch,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const hasQuery = query.trim().length > 0;
  const noResults = hasQuery && ejes.length === 0 && matches.length === 0;
  const countLabel = hasQuery
    ? `${ejes.length} de ${totalEjes} ejes`
    : `${totalEjes} ejes · del 1 al ${totalEjes}`;

  const handleSelectEje = (ejeId) => {
    setSheetOpen(false);
    onSelectEje(ejeId);
  };
  const handleSelectMatch = (match) => {
    setSheetOpen(false);
    onSelectMatch(match);
  };

  const clearAction = (
    <button
      type="button"
      onClick={() => onQueryChange("")}
      className="mt-5 h-11 rounded-md border-2 border-ds-navy-900 bg-white px-5 text-sm font-bold text-ds-navy-900 hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
    >
      Limpiar búsqueda
    </button>
  );

  const emptyState = noResults ? (
    <EmptyState
      icon={Search}
      title={`No encontramos resultados para “${query.trim()}”`}
      hint="Revisá la ortografía o probá con otra palabra clave, por ejemplo: violencias, consumos o ausentismo."
      action={clearAction}
    />
  ) : (
    <EmptyState
      icon={Route}
      title="Debes seleccionar un eje para ver los títulos y pasos del protocolo."
      hint="Elegí una tarjeta: los pasos se habilitan en orden y cada paso desbloquea el siguiente."
    />
  );

  return (
    <section id="selector-de-eje" aria-labelledby="eje-principal-titulo" className="scroll-mt-[calc(var(--header-h)+16px)]">
      <div className="flex items-end justify-between gap-4">
        <h2 id="eje-principal-titulo" className="text-2xl font-bold leading-8 text-ds-navy-900">
          Eje principal
        </h2>
        <p className="hidden text-sm leading-5 text-ds-n-700 md:block" aria-live="polite">
          {countLabel}
        </p>
      </div>

      {/* Mobile: un único control que abre la hoja inferior */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className="mt-4 flex h-14 w-full items-center gap-3 rounded-lg border-2 border-ds-navy-900 bg-white px-4 text-left text-base font-bold text-ds-navy-900 focus-visible:shadow-ds-focus focus-visible:outline-none"
        >
          <TextSearch size={20} strokeWidth={2} aria-hidden="true" />
          <span className="flex-1">Elegí un eje</span>
          <ChevronRight size={20} strokeWidth={2} aria-hidden="true" className="rotate-90" />
        </button>
        <p className="mt-2 text-sm leading-5 text-ds-n-700">{totalEjes} ejes · del 1 al {totalEjes}</p>
      </div>

      {/* Desktop: buscador + tarjetas */}
      <div className="mt-4 hidden md:block">
        <SearchField
          id="eje-search"
          value={query}
          onChange={onQueryChange}
          placeholder="Busca por eje, título, subtítulo o palabras clave…"
        />
        {ejes.length ? (
          <ul className="mt-6 grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ejes.map((eje) => (
              <EjeCard key={eje.id} eje={eje} onSelect={handleSelectEje} />
            ))}
          </ul>
        ) : null}
        <MatchList matches={matches} onSelectMatch={handleSelectMatch} />
      </div>

      <div className="mt-6">{emptyState}</div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        titleId="eje-sheet-titulo"
        title="Eje principal"
        widthClassName="md:hidden"
      >
        <div className="px-5 pb-6">
          <SearchField
            id="eje-search-mobile"
            value={query}
            onChange={onQueryChange}
            placeholder="Busca por eje, título, subtítulo…"
          />
          <p className="mt-4 text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700" aria-live="polite">
            {hasQuery ? `${ejes.length} de ${totalEjes} ejes` : `${totalEjes} ejes`}
          </p>
          {ejes.length ? (
            <ul className="mt-3 list-none space-y-2">
              {ejes.map((eje) => (
                <li key={eje.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectEje(eje.id)}
                    className="flex min-h-[56px] w-full items-center gap-3 rounded-lg bg-ds-navy-100 px-3 py-2.5 text-left focus-visible:shadow-ds-focus focus-visible:outline-none"
                  >
                    <EjeIcon numero={eje.numero} className="h-12 w-12" />
                    <span className="min-w-0 flex-1">
                      <EjeLabel numero={eje.numero} />
                      <span className="block text-base font-bold leading-6 text-ds-navy-900">{eje.nombre}</span>
                    </span>
                    <ChevronRight size={20} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ds-navy-900" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <MatchList matches={matches} onSelectMatch={handleSelectMatch} />
          {noResults ? <div className="mt-4">{emptyState}</div> : null}
        </div>
      </Sheet>
    </section>
  );
}
