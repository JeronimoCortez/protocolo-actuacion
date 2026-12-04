"use client";

import { useEffect, useRef, useState } from "react";
import { Link2 } from "lucide-react";

const COPIED_MS = 2000;

// Copia la URL de la página con el hash del encabezado. En desktop (xl con puntero fino) aparece al pasar
// el mouse o dar foco al título; en pantallas táctiles o angostas queda siempre visible a la derecha.
export default function CopyAnchorButton({ targetId, headingText, className = "" }) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const handleCopy = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${targetId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <span data-print-hide className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copiar enlace a “${headingText}”`}
        className="peer flex h-11 w-11 items-center justify-center rounded-full text-ds-navy-900 transition-opacity focus-visible:opacity-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none group-hover/heading:opacity-100 [@media(hover:hover)_and_(min-width:1280px)]:opacity-0"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ds-navy-100 transition-colors hover:bg-ds-n-200 motion-reduce:transition-none">
          <Link2 size={18} strokeWidth={2} aria-hidden="true" />
        </span>
      </button>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded px-2.5 py-1 text-sm font-semibold leading-5 text-white ${
          copied ? "block bg-ds-green-700" : "hidden bg-ds-navy-900 peer-hover:block peer-focus-visible:block"
        }`}
      >
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Enlace copiado" : ""}
      </span>
    </span>
  );
}
