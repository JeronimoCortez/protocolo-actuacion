"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { matchHeaderSearchEntries } from "../data/headerSearchIndex";
import { SearchIcon } from "./icons";

const FIELD_BASE =
  "flex items-center gap-2 rounded-md border-[1.5px] border-ds-n-300 bg-white pl-[10.5px] pr-3 focus-within:border-2 focus-within:border-ds-blue-600 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-[0.5px] focus-within:outline-ds-blue-600";

const INPUT_BASE =
  "w-full border-none bg-transparent font-normal text-ds-navy-900 outline-none placeholder:text-ds-n-600";

// Estilos del campo del header (44px / 15px). También los usa el buscador del menú móvil.
export const SEARCH_FIELD = `${FIELD_BASE} h-11`;
export const SEARCH_INPUT = `${INPUT_BASE} text-[15px]`;

const SIZES = {
  md: { field: SEARCH_FIELD, input: SEARCH_INPUT },
  lg: { field: `${FIELD_BASE} h-12`, input: `${INPUT_BASE} text-base` },
};

// Buscador por títulos con vista previa de resultados (header desktop y hero de la home).
export default function HeaderSearch({
  size = "md",
  ariaLabel = "Buscar",
  className = "",
  fieldClassName = "",
  dropdownClassName = "",
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const styles = SIZES[size] ?? SIZES.md;

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return matchHeaderSearchEntries(searchQuery).slice(0, 8);
  }, [searchQuery]);

  const goToResult = (entry) => {
    if (!entry?.href) return;
    router.push(entry.href);
    setSearchQuery("");
  };

  const handleSearchSubmit = () => {
    if (!searchResults.length) return;
    goToResult(searchResults[0]);
  };

  return (
    <div className={`relative ${className}`.trim()}>
      <label className={`${styles.field} ${fieldClassName}`.trim()}>
        <SearchIcon className="h-5 w-5 shrink-0 text-ds-n-600" />
        <input
          type="text"
          placeholder="Buscar títulos..."
          aria-label={ariaLabel}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            handleSearchSubmit();
          }}
          className={styles.input}
        />
      </label>

      {searchQuery.trim() ? (
        <div
          className={`absolute top-[calc(100%+8px)] z-50 max-h-72 overflow-auto rounded-lg border border-ds-n-200 bg-white shadow-lg ${dropdownClassName}`.trim()}
        >
          {searchResults.length ? (
            searchResults.map((result) => (
              <button
                key={result.id}
                type="button"
                onClick={() => goToResult(result)}
                className="flex w-full items-start justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left transition last:border-b-0 hover:bg-slate-50"
              >
                <span className="control-text font-medium text-slate-900">{result.title}</span>
                <span className="text-xs text-slate-500">{result.subtitle}</span>
              </button>
            ))
          ) : (
            <p className="supporting-copy px-3 py-2">Sin resultados por título.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
