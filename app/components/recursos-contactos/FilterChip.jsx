import { X } from "lucide-react";

// Chip de filtro activo. En mobile se oculta el prefijo ("Departamento:") para ahorrar espacio;
// el botón × lleva el nombre completo para lectores de pantalla.
export default function FilterChip({ icon: Icon, prefix, text, removeLabel, onRemove }) {
  return (
    <li className="inline-flex min-h-11 max-w-full items-center rounded-full border-[1.5px] border-ds-navy-900 bg-white pl-3 text-sm font-bold leading-5 text-ds-navy-900 md:min-h-9">
      <Icon size={16} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      <span className="ml-1.5 min-w-0 truncate">
        <span className="hidden md:inline">{prefix} </span>
        {text}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="ml-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none md:h-9 md:w-9"
      >
        <X size={16} strokeWidth={2.25} aria-hidden="true" />
      </button>
    </li>
  );
}
