"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import Sheet from "./Sheet";

// Insignia con el código del título (también la usa el encabezado del Acta de situaciones emergentes)
export function CodeBadge({ code, selected }) {
  return (
    <span
      className={`inline-flex h-8 min-w-[44px] shrink-0 items-center justify-center rounded-md border px-2.5 text-sm font-bold ${
        selected ? "border-ds-navy-900 bg-ds-navy-900 text-white" : "border-ds-n-300 bg-white text-ds-navy-900"
      }`}
    >
      {code}
    </span>
  );
}

function OptionRow({ option, selected, accentColor, onPick, optionRef }) {
  return (
    <button
      ref={optionRef}
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onPick(option.id)}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-base leading-6 text-ds-navy-900 hover:bg-ds-navy-50 focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)] focus-visible:outline-none ${
        selected ? "bg-ds-navy-100 font-semibold" : ""
      }`}
      style={selected ? { boxShadow: `inset 4px 0 0 ${accentColor}` } : undefined}
    >
      <CodeBadge code={option.code} selected={selected} />
      <span className="min-w-0 flex-1">{option.name}</span>
      {selected ? <Check size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" /> : null}
    </button>
  );
}

// Selector de títulos del eje (subejes): desplegable en desktop, hoja inferior en mobile.
export default function TitleSelector({ options, value, onChange, accentColor }) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const selectedRef = useRef(null);
  const listboxId = useId();
  const labelId = useId();
  const selected = options.find((option) => option.id === value) ?? null;

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open || isMobile) return undefined;
    const handlePointer = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open, isMobile]);

  useEffect(() => {
    if (open && !isMobile) {
      const frame = requestAnimationFrame(() => {
        (selectedRef.current ?? rootRef.current?.querySelector('[role="option"]'))?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [open, isMobile]);

  const handlePick = (id) => {
    setOpen(false);
    if (id !== value) onChange(id);
    if (!isMobile) buttonRef.current?.focus();
  };

  const handleListKeyDown = (event) => {
    const items = [...rootRef.current.querySelectorAll('[role="option"]')];
    const index = items.indexOf(document.activeElement);
    const move = (next) => {
      event.preventDefault();
      items[(next + items.length) % items.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(items.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "Tab") setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <p id={labelId} className="mb-2 text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">
        Título del eje · {options.length} {options.length === 1 ? "disponible" : "disponibles"}
      </p>
      <button
        ref={buttonRef}
        id="titulo-selector-btn"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={`${labelId} titulo-selector-btn`}
        onClick={() => setOpen((previous) => !previous)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-lg bg-white px-3 py-2 text-left text-ds-navy-900 transition-colors focus-visible:shadow-ds-focus focus-visible:outline-none ${
          open ? "border-2 border-ds-navy-900" : "border-[1.5px] border-ds-n-300 hover:border-ds-navy-900"
        }`}
      >
        {selected ? <CodeBadge code={selected.code} selected /> : null}
        <span className={`min-w-0 flex-1 text-base leading-6 ${selected ? "font-medium text-ds-navy-900" : "font-bold text-ds-n-700"}`}>
          {selected ? selected.name : "Seleccioná un título para ver los pasos"}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-sm font-bold">
          <span className="hidden md:inline">Cambiar título</span>
          <ChevronDown
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={`transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open && !isMobile ? (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          onKeyDown={handleListKeyDown}
          className="absolute inset-x-0 top-full z-30 mt-2 animate-popover-in space-y-1 rounded-lg border border-ds-n-200 bg-white p-2 shadow-ds-raised motion-reduce:animate-none"
        >
          {options.map((option) => (
            <OptionRow
              key={option.id}
              option={option}
              selected={option.id === value}
              accentColor={accentColor}
              onPick={handlePick}
              optionRef={option.id === value ? selectedRef : undefined}
            />
          ))}
        </div>
      ) : null}

      {isMobile ? (
        <Sheet open={open} onClose={() => setOpen(false)} titleId={`${listboxId}-sheet`} title="Título del eje" widthClassName="md:hidden">
          <div role="listbox" aria-labelledby={`${listboxId}-sheet`} className="space-y-1 px-3 pb-6" onKeyDown={handleListKeyDown}>
            {options.map((option) => (
              <OptionRow key={option.id} option={option} selected={option.id === value} accentColor={accentColor} onPick={handlePick} />
            ))}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
