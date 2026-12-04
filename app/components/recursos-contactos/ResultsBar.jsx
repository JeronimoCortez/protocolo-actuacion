"use client";

import { ArrowDownWideNarrow, ChevronDown } from "lucide-react";
import DownloadContactsTableButton from "../DownloadContactsTableButton";
import PrintContactsTableButton from "../PrintContactsTableButton";

// Barra sobre la lista: total (h2) + subtítulo contextual, selector de orden y acciones PDF / imprimir.
// busy: estado de carga (todo deshabilitado). liveText se anuncia con aria-live al cambiar.
export default function ResultsBar({
  title,
  subtitle,
  liveText = "",
  orderOptions = [],
  order,
  onOrderChange,
  contacts = [],
  printTitle,
  busy = false,
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-6">
      <div className="min-w-0">
        <h2 className="text-[22px] font-bold leading-7 text-ds-navy-900 md:text-2xl md:leading-8">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-sm leading-5 text-ds-n-700">{subtitle}</p> : null}
        <p className="sr-only" aria-live="polite">
          {liveText}
        </p>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <div className="relative order-2 md:order-1 md:w-[180px] md:shrink-0">
          <label htmlFor="orden-contactos" className="sr-only">
            Orden
          </label>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center gap-2 text-[15px] font-bold text-ds-navy-900">
            <ArrowDownWideNarrow size={20} strokeWidth={2} className="shrink-0" />
            Orden:
          </span>
          <select
            id="orden-contactos"
            value={order}
            onChange={(event) => onOrderChange(event.target.value)}
            disabled={busy || orderOptions.length < 2}
            className="h-11 w-full appearance-none rounded-md border-[1.5px] border-ds-n-300 bg-white pl-[92px] pr-10 text-[15px] font-bold text-ds-navy-900 outline-none transition-colors hover:border-ds-navy-900 focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            {orderOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ds-navy-900"
          />
        </div>

        {/* Mobile: dos botones a lo ancho; desde md, un grupo unido */}
        <div className="order-1 grid grid-cols-2 gap-2 md:order-2 md:flex md:gap-0">
          <DownloadContactsTableButton
            contacts={contacts}
            title={printTitle}
            filename={`contactos-${Date.now()}.pdf`}
            disabled={busy}
            className="md:rounded-r-none"
          />
          <PrintContactsTableButton
            contacts={contacts}
            title={printTitle}
            label="Imprimir tabla"
            disabled={busy}
            className="md:-ml-0.5 md:rounded-l-none"
          />
        </div>
      </div>
    </div>
  );
}
