"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { trapTabKey } from "../../lib/focusTrap";

// Contenedor modal: hoja inferior en mobile, diálogo centrado desde md.
// Maneja Esc, foco atrapado, bloqueo de scroll y devolución del foco al cerrar.
export default function Sheet({
  open,
  onClose,
  titleId,
  eyebrow,
  title,
  icon = null,
  accentColor = null,
  widthClassName = "md:max-w-[760px]",
  footer = null,
  // false: el foco inicial va al primer [data-autofocus] del contenido en lugar del botón Cerrar
  autoFocusClose = true,
  // Ajustes opcionales (visor de Anexos): grosor del acento, velo, forma del panel y cuerpo sin scroll propio
  accentWidth = 4,
  backdropClassName = "bg-[color-mix(in_srgb,var(--ds-navy-950)_60%,transparent)]",
  panelClassName = "max-h-[88vh] md:max-h-[calc(100vh-48px)] md:rounded-xl",
  bodyClassName = "overflow-y-auto",
  children,
}) {
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    returnFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      panelRef.current?.querySelector("[data-autofocus]")?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      const target = returnFocusRef.current;
      if (target && typeof target.focus === "function") target.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center md:items-center md:p-6"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
          return;
        }
        trapTabKey(event, panelRef.current);
      }}
    >
      <div
        className={`absolute inset-0 animate-fade-in motion-reduce:animate-none ${backdropClassName}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex w-full animate-sheet-up flex-col overflow-hidden rounded-t-2xl bg-white shadow-ds-raised motion-reduce:animate-none md:animate-dialog-in ${panelClassName} ${widthClassName}`}
        style={accentColor ? { borderTop: `${accentWidth}px solid ${accentColor}` } : undefined}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-ds-n-300 md:hidden" aria-hidden="true" />
        <header className="flex items-start gap-3 px-5 pb-3 pt-4 md:px-7 md:pt-5">
          {icon ? <div className="shrink-0">{icon}</div> : null}
          <div className="min-w-0 flex-1">
            {eyebrow ? (
              <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">{eyebrow}</p>
            ) : null}
            <h2 id={titleId} className="text-xl font-bold leading-7 text-ds-navy-900 md:text-2xl md:leading-8">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-autofocus={autoFocusClose ? true : undefined}
            aria-label="Cerrar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none"
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>
        <div className={`min-h-0 flex-1 ${bodyClassName}`}>{children}</div>
        {footer ? <footer className="shrink-0 border-t border-ds-n-200 bg-white px-5 py-4 md:px-7">{footer}</footer> : null}
      </div>
    </div>
  );
}
