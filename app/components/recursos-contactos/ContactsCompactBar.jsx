"use client";

import { useEffect, useState } from "react";
import DownloadContactsTableButton from "../DownloadContactsTableButton";
import PrintContactsTableButton from "../PrintContactsTableButton";
import ContactSearchField from "./ContactSearchField";
import ViewSegmentedControl from "./ViewSegmentedControl";

// Alto de la barra (sin contar el header): 112px en mobile (2 filas), 68px desde md (1 fila).
// El contenido debajo usa estos valores en scroll-margin-top para no quedar tapado.
export const COMPACT_BAR_SCROLL_MARGIN =
  "[&_*]:scroll-mt-[calc(var(--header-h)+128px)] md:[&_*]:scroll-mt-[calc(var(--header-h)+84px)]";

function readHeaderHeight() {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h"));
  return Number.isFinite(value) ? value : 0;
}

// true cuando el elemento ya pasó por debajo del header sticky (scroll hacia abajo).
export function useScrolledPast(ref) {
  const [scrolledPast, setScrolledPast] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    // --header-h cambia en xl: se vuelve a observar con el margen nuevo
    const desktopMedia = window.matchMedia("(min-width: 1280px)");
    let observer = null;

    const observe = () => {
      observer?.disconnect();
      const headerHeight = readHeaderHeight();
      observer = new IntersectionObserver(
        ([entry]) => setScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < headerHeight),
        { rootMargin: `-${headerHeight}px 0px 0px 0px` }
      );
      observer.observe(element);
    };

    observe();
    desktopMedia.addEventListener("change", observe);
    return () => {
      observer?.disconnect();
      desktopMedia.removeEventListener("change", observe);
    };
  }, [ref]);

  return scrolledPast;
}

// Barra fija bajo el header que reemplaza al panel de filtros cuando sale de la pantalla.
// Mobile: segmentado arriba y buscador abajo. md+: una fila con segmentado, buscador, total y acciones solo con icono.
export default function ContactsCompactBar({ visible, view, onViewChange, searchFieldProps, contacts, printTitle }) {
  const total = contacts.length;

  return (
    <div
      inert={!visible}
      aria-hidden={visible ? undefined : true}
      className={`fixed inset-x-0 top-[var(--header-h)] z-40 border-b border-ds-n-200 bg-white shadow-ds-card-sm transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none print:hidden ${
        visible ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
      }`}
    >
      <div className="mx-auto flex h-[112px] w-full max-w-[1440px] flex-col justify-center gap-1.5 px-4 md:h-[68px] md:flex-row md:items-center md:gap-4 md:px-10 xl:px-20">
        <ViewSegmentedControl
          value={view}
          onChange={onViewChange}
          ariaLabel="Ver"
          className="w-full md:w-[340px] md:shrink-0"
        />
        <ContactSearchField
          {...searchFieldProps}
          id="contact-search-compacto"
          labelClassName="sr-only"
          placeholder="Buscar contactos"
          compact
          className="min-w-0 md:flex-1"
        />
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <p className="whitespace-nowrap px-1 text-[15px] font-bold leading-5 text-ds-navy-900">
            {total} contacto{total === 1 ? "" : "s"}
          </p>
          <DownloadContactsTableButton
            contacts={contacts}
            title={printTitle}
            filename={`contactos-${Date.now()}.pdf`}
            variant="icon"
          />
          <PrintContactsTableButton contacts={contacts} title={printTitle} label="Imprimir tabla" variant="icon" />
        </div>
      </div>
    </div>
  );
}
