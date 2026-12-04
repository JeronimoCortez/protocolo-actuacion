"use client";

import { useRef } from "react";
import { BookUser, MapPin } from "lucide-react";
import { DATOS_INTERES_LABEL } from "../../lib/contactos";

export const VIEW_OPTIONS = [
  { value: "interes", label: DATOS_INTERES_LABEL, Icon: BookUser },
  { value: "departamento", label: "Por departamento", Icon: MapPin },
];

// Control segmentado "Ver": radiogroup con foco itinerante; flechas izq/der (y arr/abajo) mueven y seleccionan.
export default function ViewSegmentedControl({ value, onChange, labelledBy, ariaLabel, className = "" }) {
  const optionRefs = useRef([]);

  const selectAt = (index) => {
    const total = VIEW_OPTIONS.length;
    const nextIndex = (index + total) % total;
    onChange(VIEW_OPTIONS[nextIndex].value);
    optionRefs.current[nextIndex]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      selectAt(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      selectAt(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectAt(VIEW_OPTIONS.length - 1);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      className={`grid grid-cols-2 gap-1 rounded-lg bg-ds-navy-100 p-1 ${className}`}
    >
      {VIEW_OPTIONS.map(({ value: optionValue, label, Icon }, index) => {
        const checked = value === optionValue;
        return (
          <button
            key={optionValue}
            ref={(node) => {
              optionRefs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => {
              if (!checked) onChange(optionValue);
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`flex h-11 min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border-[1.5px] px-3 text-sm leading-5 transition-colors focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none md:h-10 md:text-[15px] ${
              checked
                ? "border-ds-navy-900 bg-white font-bold text-ds-navy-900"
                : "border-transparent font-semibold text-ds-n-700 hover:bg-white/70 hover:text-ds-navy-900"
            }`}
          >
            <Icon size={18} strokeWidth={checked ? 2.25 : 2} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
