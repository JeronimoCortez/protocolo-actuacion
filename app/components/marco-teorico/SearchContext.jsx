"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { searchDocument } from "../../lib/documentSearch";

const DEBOUNCE_MS = 150;

const SearchContext = createContext(null);

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Estado único de la búsqueda: lo comparten el campo de la toolbar, el de la barra compacta y el de mobile.
export function SearchProvider({ blocks, children }) {
  const [inputValue, setInputValue] = useState("");
  const [query, setQuery] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  // false hasta la primera navegación: Enter recién tipeado va a la coincidencia 1, no a la 2
  const [visited, setVisited] = useState(false);
  const [scrollRequest, setScrollRequest] = useState(0);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setQuery(inputValue), DEBOUNCE_MS);
    return () => window.clearTimeout(timeout);
  }, [inputValue]);

  const results = useMemo(() => searchDocument(blocks, query), [blocks, query]);
  const total = results?.matches.length ?? 0;

  useEffect(() => {
    setCurrentIndex(0);
    setVisited(false);
  }, [query]);

  const goTo = useCallback(
    (index) => {
      if (!total) return;
      setCurrentIndex(((index % total) + total) % total);
      setVisited(true);
      setScrollRequest((value) => value + 1);
    },
    [total]
  );

  const next = useCallback(() => goTo(visited ? currentIndex + 1 : currentIndex), [goTo, visited, currentIndex]);
  const previous = useCallback(() => goTo(visited ? currentIndex - 1 : total - 1), [goTo, visited, currentIndex, total]);

  const clear = useCallback(() => {
    setInputValue("");
    setQuery("");
  }, []);

  // Centra la coincidencia actual en la ventana: queda lejos de las barras fijas de arriba y del FAB de abajo
  useEffect(() => {
    if (!scrollRequest) return;
    const mark = document.querySelector(`[data-match-index="${currentIndex}"]`);
    mark?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
  }, [scrollRequest, currentIndex]);

  const currentMatch = visited && results ? results.matches[currentIndex] ?? null : null;

  let announcement = "";
  if (results) {
    if (!total) announcement = `No encontramos resultados para “${query.trim()}”`;
    else if (visited) announcement = `Coincidencia ${currentIndex + 1} de ${total}`;
    else announcement = `${total} ${total === 1 ? "coincidencia" : "coincidencias"} en ${results.sections.length} ${results.sections.length === 1 ? "sección" : "secciones"}`;
  }

  const value = useMemo(
    () => ({
      inputValue,
      setInputValue,
      results,
      total,
      currentIndex: results ? currentIndex : -1,
      currentMatch,
      // Título que contiene la coincidencia actual: el índice amplía su sección
      revealHeadingId: currentMatch?.headingId ?? null,
      next,
      previous,
      goTo,
      clear,
      mobileSearchOpen,
      setMobileSearchOpen,
    }),
    [inputValue, results, total, currentIndex, currentMatch, next, previous, goTo, clear, mobileSearchOpen]
  );

  return (
    <SearchContext.Provider value={value}>
      {children}
      {/* Un solo anuncio para todos los campos, sin mover el foco */}
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </SearchContext.Provider>
  );
}

export function useDocumentSearch() {
  const context = useContext(SearchContext);
  if (!context) throw new Error("useDocumentSearch debe usarse dentro de <SearchProvider>");
  return context;
}
