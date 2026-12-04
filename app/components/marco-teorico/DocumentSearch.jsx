"use client";

import { forwardRef, useId, useRef } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { stripInlineMarkdown } from "../../lib/marcoTeorico";
import { useDocumentSearch } from "./SearchContext";

const ICON_BUTTON =
  "flex shrink-0 items-center justify-center rounded-md text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:text-ds-n-300 disabled:hover:bg-transparent motion-reduce:transition-none";

// Campo "Buscar en el documento…": contador, anterior/siguiente y limpiar dentro del campo.
// Enter = siguiente, Shift+Enter = anterior, Esc = limpiar (el foco queda en el campo).
export const DocumentSearchField = forwardRef(function DocumentSearchField(
  { className = "w-full xl:w-[440px]", compact = false, onEscapeEmpty },
  forwardedRef
) {
  const { inputValue, setInputValue, results, total, currentIndex, currentMatch, next, previous, clear } = useDocumentSearch();
  const inputId = useId();
  const counterId = useId();
  const localRef = useRef(null);
  const inputRef = forwardedRef ?? localRef;
  const buttonSize = compact ? "h-9 w-9" : "h-11 w-10";

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) previous();
      else next();
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (inputValue) clear();
      else onEscapeEmpty?.();
    }
  };

  const clearAndFocus = () => {
    clear();
    inputRef.current?.focus();
  };

  return (
    <div
      role="search"
      className={`relative flex items-center gap-1 rounded-md border-[1.5px] border-ds-n-300 bg-white pr-1.5 transition-shadow focus-within:border-ds-blue-600 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ds-blue-600)_25%,transparent)] motion-reduce:transition-none ${
        compact ? "h-11" : "h-[52px]"
      } ${className}`}
    >
      <label htmlFor={inputId} className="sr-only">
        Buscar en el documento
      </label>
      <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none ml-3.5 shrink-0 text-ds-n-600" />
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        value={inputValue}
        onChange={(event) => setInputValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Buscar en el documento…"
        autoComplete="off"
        spellCheck={false}
        aria-describedby={results ? counterId : undefined}
        className="h-full min-w-0 flex-1 bg-transparent pl-1.5 text-base text-ds-n-900 placeholder:text-ds-n-600 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
      />
      {results ? (
        <>
          <span id={counterId} className="shrink-0 whitespace-nowrap px-1 text-sm font-bold leading-5 text-ds-navy-900">
            {total ? `${currentMatch ? currentIndex + 1 : 1} de ${total}` : "0 de 0"}
          </span>
          <button type="button" onClick={previous} disabled={!total} aria-label="Coincidencia anterior" className={`${ICON_BUTTON} ${buttonSize} border border-ds-n-300`}>
            <ChevronUp size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <button type="button" onClick={next} disabled={!total} aria-label="Coincidencia siguiente" className={`${ICON_BUTTON} ${buttonSize} border border-ds-n-300`}>
            <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </>
      ) : null}
      {inputValue ? (
        <button type="button" onClick={clearAndFocus} aria-label="Limpiar búsqueda" className={`${ICON_BUTTON} ${buttonSize} rounded-full bg-ds-navy-100`}>
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
});

// Tira bajo la toolbar: resumen + chips por sección, o el aviso de "sin resultados"
export function SearchResultsBar({ suggestions = [] }) {
  const { results, total, goTo, clear } = useDocumentSearch();
  if (!results) return null;

  if (!total) {
    return (
      <div className="mt-4 flex flex-col gap-4 rounded-lg border-[1.5px] border-ds-n-200 bg-white p-4 md:flex-row md:items-center md:gap-6 md:px-6 md:py-6 print:hidden">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-ds-navy-100 text-ds-navy-900 md:h-[72px] md:w-[72px]">
            <Search size={28} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="break-words text-lg font-bold leading-6 text-ds-navy-900 md:text-[22px] md:leading-7">
              No encontramos resultados para “{results.query}”
            </p>
            <p className="mt-1 text-[15px] leading-6 text-ds-n-700 md:text-base">
              Revisá la ortografía o probá con otra palabra clave
              {suggestions.length ? `, por ejemplo: ${suggestions.slice(0, -1).join(", ")} o ${suggestions.at(-1)}.` : "."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={clear}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-[15px] font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <X size={20} strokeWidth={2} aria-hidden="true" />
          Limpiar búsqueda
        </button>
      </div>
    );
  }

  const sectionCount = results.sections.length;
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-lg bg-ds-navy-100 px-4 py-3 md:flex-row md:items-center md:gap-6 md:px-5 print:hidden">
      <p className="flex shrink-0 items-center gap-3 text-base font-bold leading-6 text-ds-navy-900 md:text-[17px]">
        <Search size={22} strokeWidth={2} aria-hidden="true" />
        {total} {total === 1 ? "coincidencia" : "coincidencias"} en {sectionCount} {sectionCount === 1 ? "sección" : "secciones"}
      </p>
      <ul aria-label="Coincidencias por sección" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
        {results.sections.map((section) => (
          <li key={section.id} className="shrink-0">
            <button
              type="button"
              onClick={() => goTo(section.firstIndex)}
              className="flex min-h-11 items-center whitespace-nowrap rounded-full border-[1.5px] border-ds-n-300 bg-white px-3.5 text-sm font-semibold text-ds-navy-900 transition-colors hover:border-ds-navy-900 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
            >
              {stripInlineMarkdown(section.text)} · {section.count}
              <span className="sr-only"> {section.count === 1 ? "coincidencia" : "coincidencias"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
