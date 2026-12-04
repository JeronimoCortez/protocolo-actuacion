"use client";

import { Search } from "lucide-react";

// Buscador de contactos con vista previa. Lo usan el panel de filtros y la barra compacta (mismo estado).
export default function ContactSearchField({
  id,
  label = "Buscar contactos",
  labelClassName = "mb-2 block text-sm font-bold leading-5 text-ds-navy-900",
  placeholder = "Nombre, teléfono, correo o dirección",
  value,
  onValueChange,
  onFocus,
  onSubmit,
  onEscape,
  previewOpen,
  previewResults,
  onSelectPreview,
  compact = false,
  inputRef,
  className = "",
}) {
  const previewId = `${id}-vista-previa`;
  const showPreview = previewOpen && value.trim();

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div className="relative">
        <Search
          size={20}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ds-n-600"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          enterKeyHint="search"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onFocus={onFocus}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmit();
            } else if (event.key === "Escape" && showPreview) {
              event.preventDefault();
              onEscape();
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          aria-controls={showPreview ? previewId : undefined}
          className={`w-full rounded-lg border-[1.5px] border-ds-n-300 bg-white pl-11 pr-3 text-base text-ds-n-900 outline-none transition-colors placeholder:text-ds-n-600 focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus motion-reduce:transition-none ${
            compact ? "h-11" : "h-11 md:h-12"
          }`}
        />

        {showPreview ? (
          <div
            id={previewId}
            className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-ds-n-200 bg-white py-1 shadow-ds-raised"
          >
            {previewResults.length ? (
              previewResults.map((contact) => (
                <button
                  key={`preview-${contact.id}`}
                  type="button"
                  onClick={() => onSelectPreview(contact)}
                  className="flex min-h-11 w-full flex-col justify-center px-3 py-2 text-left transition-colors hover:bg-ds-navy-50 focus-visible:bg-ds-navy-50 focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)] focus-visible:outline-none motion-reduce:transition-none"
                >
                  <span className="text-[15px] font-bold leading-5 text-ds-navy-900">{contact.name}</span>
                  <span className="text-sm leading-5 text-ds-n-600">{contact.subtitle}</span>
                </button>
              ))
            ) : (
              <p role="status" className="px-3 py-2.5 text-sm text-ds-n-600">
                Sin coincidencias.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
