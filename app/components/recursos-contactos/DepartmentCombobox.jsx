"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import Sheet from "../protocolos/Sheet";
import { normalizeSearchText } from "../../lib/flexibleSearch";

const PLACEHOLDER = "Elegí un departamento";

function foldChar(char) {
  return char.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Resalta la coincidencia sin distinguir tildes ("tunu" marca "Tunu" en "Tunuyán").
function HighlightedLabel({ label, query }) {
  const normalizedQuery = normalizeSearchText(query);
  const start = normalizedQuery ? [...label].map(foldChar).join("").indexOf(normalizedQuery) : -1;
  if (start < 0) return label;
  const chars = [...label];
  const end = start + [...normalizedQuery].length;
  return (
    <>
      {chars.slice(0, start).join("")}
      <mark className="rounded-[3px] bg-ds-amber-400 px-px text-ds-navy-900">{chars.slice(start, end).join("")}</mark>
      {chars.slice(end).join("")}
    </>
  );
}

function isTypeAheadKey(event) {
  return event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey;
}

// Selector de departamento: combobox con buscador y listbox. Desplegable desde md; hoja inferior en mobile.
// options: [{ id, label, count }] (ya ordenadas). onSheetOpenChange avisa si la hoja de mobile está abierta.
export default function DepartmentCombobox({ id, label = "Departamento", labelClassName, options, value, onChange, triggerRef, onSheetOpenChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(false);
  const rootRef = useRef(null);
  const ownTriggerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  const listboxId = `${id}-lista`;
  const searchId = `${id}-buscar`;
  const sheetTitleId = `${id}-hoja-titulo`;
  const selected = options.find((option) => option.id === value) ?? null;

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return options;
    return options.filter((option) => normalizeSearchText(option.label).includes(normalizedQuery));
  }, [options, query]);

  const setTriggerNode = (node) => {
    ownTriggerRef.current = node;
    if (triggerRef) triggerRef.current = node;
  };

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    onSheetOpenChange?.(open && isMobile);
  }, [open, isMobile, onSheetOpenChange]);

  // Desktop: clic fuera cierra; el foco va al buscador del desplegable (en mobile lo hace la hoja con data-autofocus)
  useEffect(() => {
    if (!open || isMobile) return undefined;
    const frame = requestAnimationFrame(() => {
      const input = searchRef.current;
      if (!input) return;
      input.focus();
      // Con type-ahead el buscador ya trae la letra: cursor al final
      input.setSelectionRange(input.value.length, input.value.length);
    });
    const handlePointer = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", handlePointer);
    };
  }, [open, isMobile]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const openWith = (initialQuery = "") => {
    setQuery(initialQuery);
    const visible = initialQuery
      ? options.filter((option) => normalizeSearchText(option.label).includes(normalizeSearchText(initialQuery)))
      : options;
    const selectedIndex = visible.findIndex((option) => option.id === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : visible.length ? 0 : -1);
    setOpen(true);
  };

  const close = ({ returnFocus = true } = {}) => {
    setOpen(false);
    if (returnFocus && !isMobile) ownTriggerRef.current?.focus();
  };

  const pick = (optionId) => {
    close();
    if (optionId !== value) onChange(optionId);
  };

  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery);
    const normalizedQuery = normalizeSearchText(nextQuery);
    const count = normalizedQuery
      ? options.filter((option) => normalizeSearchText(option.label).includes(normalizedQuery)).length
      : options.length;
    setActiveIndex(count ? 0 : -1);
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openWith();
    } else if (isTypeAheadKey(event)) {
      // Type-ahead: abre el selector con la letra ya escrita en el buscador
      event.preventDefault();
      openWith(event.key);
    }
  };

  const handleSearchKeyDown = (event) => {
    const total = filtered.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!total) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) => (current < 0 ? (step > 0 ? 0 : total - 1) : (current + step + total) % total));
    } else if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      if (total) setActiveIndex(event.key === "PageDown" ? total - 1 : 0);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && filtered[activeIndex]) pick(filtered[activeIndex].id);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab" && !isMobile) {
      close({ returnFocus: false });
    }
  };

  const activeOptionId = activeIndex >= 0 && filtered[activeIndex] ? `${id}-opcion-${filtered[activeIndex].id}` : undefined;
  const summary = `${filtered.length} de ${options.length} departamentos`;

  const searchField = (
    <div className="relative">
      <label htmlFor={searchId} className="sr-only">
        Buscar departamento
      </label>
      <Search size={20} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ds-n-600" />
      <input
        ref={searchRef}
        id={searchId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded="true"
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        data-autofocus
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onKeyDown={handleSearchKeyDown}
        placeholder="Buscar"
        autoComplete="off"
        enterKeyHint="go"
        className="h-12 w-full rounded-lg border-[1.5px] border-ds-n-300 bg-white pl-11 pr-12 text-base text-ds-n-900 outline-none placeholder:text-ds-n-600 focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            handleQueryChange("");
            searchRef.current?.focus();
          }}
          aria-label="Limpiar búsqueda de departamento"
          className="group absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md focus-visible:shadow-ds-focus focus-visible:outline-none"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ds-navy-100 text-ds-navy-900 group-hover:bg-ds-n-200">
            <X size={16} strokeWidth={2.25} aria-hidden="true" />
          </span>
        </button>
      ) : null}
    </div>
  );

  const listbox = (
    <ul ref={listRef} id={listboxId} role="listbox" aria-label="Departamentos" className="space-y-0.5">
      {filtered.map((option, index) => {
        const isSelected = option.id === value;
        const isActive = index === activeIndex;
        return (
          <li
            key={option.id}
            id={`${id}-opcion-${option.id}`}
            role="option"
            aria-selected={isSelected}
            data-index={index}
            // mousedown sin foco: el foco se queda en el buscador
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => setActiveIndex(index)}
            onClick={() => pick(option.id)}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-base leading-6 text-ds-navy-900 ${
              isActive ? "bg-ds-navy-50 shadow-[inset_0_0_0_2px_var(--ds-blue-600)]" : ""
            } ${isSelected ? "font-bold" : "font-medium"}`}
          >
            <span className="min-w-0 flex-1">
              <HighlightedLabel label={option.label} query={query} />
            </span>
            {isSelected ? <Check size={18} strokeWidth={2.25} aria-hidden="true" className="shrink-0" /> : null}
            <span className="shrink-0 text-sm font-semibold tabular-nums text-ds-n-600">
              {option.count}
              <span className="sr-only"> contactos</span>
            </span>
          </li>
        );
      })}
    </ul>
  );

  const emptyState = filtered.length ? null : <p className="px-3 py-3 text-sm text-ds-n-700">Sin coincidencias.</p>;

  return (
    <div ref={rootRef} className="relative">
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <button
        ref={setTriggerNode}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open && !isMobile ? listboxId : undefined}
        onClick={() => (open ? close() : openWith())}
        onKeyDown={handleTriggerKeyDown}
        className={`relative flex h-11 w-full items-center gap-3 rounded-lg border-[1.5px] bg-white pl-3 pr-10 text-left text-base transition-colors focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none md:h-12 ${
          open ? "border-ds-navy-900" : "border-ds-n-300 hover:border-ds-navy-900"
        }`}
      >
        <MapPin size={20} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ds-n-600" />
        <span className={`min-w-0 flex-1 truncate ${selected ? "font-medium text-ds-n-900" : "text-ds-n-600"}`}>
          {selected ? selected.label : PLACEHOLDER}
        </span>
        <ChevronDown
          size={20}
          strokeWidth={2}
          aria-hidden="true"
          className={`absolute right-3 top-1/2 -translate-y-1/2 text-ds-navy-900 transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && !isMobile ? (
        <div className="absolute left-0 top-full z-30 mt-2 w-full min-w-[320px] animate-popover-in rounded-lg border border-ds-n-200 bg-white shadow-ds-raised motion-reduce:animate-none">
          <div className="p-2">{searchField}</div>
          <div className="max-h-[296px] overflow-y-auto px-2">
            {listbox}
            {emptyState}
          </div>
          <p role="status" className="border-t border-ds-n-200 px-4 py-2.5 text-sm font-semibold text-ds-n-700">
            {summary}
          </p>
        </div>
      ) : null}

      {isMobile ? (
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          titleId={sheetTitleId}
          title={PLACEHOLDER}
          widthClassName="md:hidden"
          autoFocusClose={false}
          footer={
            <p role="status" className="text-sm font-semibold text-ds-n-700">
              {summary}
            </p>
          }
        >
          <div className="px-5 pb-3">{searchField}</div>
          <div className="px-3 pb-4">
            {listbox}
            {emptyState}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
