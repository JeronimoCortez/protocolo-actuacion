"use client";

import { FilePen, Route, ShieldCheck } from "lucide-react";
import ProtocolStepsPdfActions from "../ProtocolStepsPdfActions";

const SEGMENT_OUTLINE = "inset 0 0 0 1px color-mix(in srgb, var(--ds-navy-900) 60%, transparent)";

// Barra segmentada: un tramo por paso (hasta 14); con más pasos, barra continua.
export function SegmentedBar({ total, completed, color, className = "" }) {
  if (!total) {
    return <div className={`h-2 rounded-full bg-ds-n-200 ${className}`} aria-hidden="true" />;
  }
  if (total > 14) {
    return (
      <div className={`h-2 overflow-hidden rounded-full bg-ds-n-200 ${className}`} aria-hidden="true">
        <div
          className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(completed / total) * 100}%`, backgroundColor: color, boxShadow: SEGMENT_OUTLINE }}
        />
      </div>
    );
  }
  return (
    <div className={`flex gap-1 ${className}`} aria-hidden="true">
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className="h-2 min-w-0 flex-1 rounded-full bg-ds-n-200"
          style={index < completed ? { backgroundColor: color, boxShadow: SEGMENT_OUTLINE } : undefined}
        />
      ))}
    </div>
  );
}

// "Confeccionar acta" (Acta para registro de situaciones emergentes). Sin `onOpenActa` no se muestra: los apartados
// que usan el Acta del Anexo I no lo llevan (data/actaSituaciones.js). Recibe el botón para devolverle el foco al cerrar.
const ACTA_BUTTON =
  "flex items-center justify-center gap-2 rounded-md bg-ds-navy-900 text-sm font-bold text-white transition-colors hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none";

function ProgressSemantics({ completed, total, percent }) {
  return <span role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={`${completed} de ${total} pasos completados`} className="sr-only" />;
}

// Tarjeta de escritorio (columna derecha, fija al desplazarse)
export function RoadmapCard({ total, completed, percent, nextLabel, color, onOpenActa = null, pdfProps }) {
  const isDone = total > 0 && completed === total;
  return (
    <section aria-labelledby="hoja-ruta-titulo" className="rounded-lg border border-ds-n-200 bg-white p-5 shadow-ds-card">
      <h2 id="hoja-ruta-titulo" className="flex items-center gap-2.5 text-base font-bold leading-6 text-ds-navy-900">
        <Route size={22} strokeWidth={2} aria-hidden="true" />
        ACTA
      </h2>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-ds-n-900" aria-live="polite">
          {completed} / {total} pasos completados
        </p>
        <p className="text-[28px] font-bold leading-8 text-ds-navy-900">{percent}%</p>
      </div>
      <ProgressSemantics completed={completed} total={total} percent={percent} />
      <SegmentedBar total={total} completed={completed} color={color} className="mt-2" />
      {isDone ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-bold leading-5 text-ds-green-800">
          <ShieldCheck size={18} strokeWidth={2} aria-hidden="true" />
          Protocolo completado
        </p>
      ) : (
        <p className="mt-3 text-sm font-semibold leading-5 text-ds-n-700">{nextLabel ? `Siguiente: ${nextLabel}` : "Sin pasos"}</p>
      )}
      {onOpenActa ? (
        <button type="button" onClick={(event) => onOpenActa(event.currentTarget)} className={`${ACTA_BUTTON} mt-4 h-12 w-full px-4`}>
          <FilePen size={18} strokeWidth={2} aria-hidden="true" />
          Confeccionar acta
        </button>
      ) : null}
      <div className="mt-3">
        <ProtocolStepsPdfActions {...pdfProps} variant="card" />
      </div>
    </section>
  );
}

// Versión compacta (mobile y tablet): barra fija bajo el header
export function RoadmapCompact({ total, completed, percent, color, onOpenActa = null, pdfProps }) {
  return (
    <section
      aria-label="Hoja de ruta"
      className="sticky top-[calc(var(--header-h)+8px)] z-20 flex lg:hidden items-center gap-3 rounded-lg border border-ds-n-200 bg-white p-3 shadow-ds-card"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold leading-5 text-ds-navy-900">
            <Route size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
            Acta
          </h2>
          <p className="text-base font-bold leading-5 text-ds-navy-900">{percent}%</p>
        </div>
        <p className="mt-0.5 text-xs leading-4 text-ds-n-900" aria-live="polite">
          {completed} / {total} pasos completados
        </p>
        <ProgressSemantics completed={completed} total={total} percent={percent} />
        <SegmentedBar total={total} completed={completed} color={color} className="mt-2" />
      </div>
      <div className="flex shrink-0 gap-2">
        {onOpenActa ? (
          <button
            type="button"
            onClick={(event) => onOpenActa(event.currentTarget)}
            aria-label="Confeccionar acta"
            title="Confeccionar acta"
            className={`${ACTA_BUTTON} h-11 w-11`}
          >
            <FilePen size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : null}
        <ProtocolStepsPdfActions {...pdfProps} variant="icons" />
      </div>
    </section>
  );
}
