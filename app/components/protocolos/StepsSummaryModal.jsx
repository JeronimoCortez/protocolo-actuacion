"use client";

import { Check, ListChecks, Lock } from "lucide-react";
import { EjeIcon } from "../brandIcons";
import ProtocolStepsPdfActions from "../ProtocolStepsPdfActions";
import Sheet from "./Sheet";
import { SegmentedBar } from "./RoadmapCard";
import { getEjeTheme } from "./ejeTheme";

export default function StepsSummaryModal({ open, onClose, eje, protocolTitle, entries, completedSteps, onToggleStep, pdfProps }) {
  if (!eje) return null;
  const theme = getEjeTheme(eje.numero);
  const total = entries.length;
  const completed = entries.filter((entry) => completedSteps[entry.id]).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const currentIndex = entries.findIndex((entry) => !completedSteps[entry.id]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      titleId="resumen-pasos-titulo"
      eyebrow={`Eje ${eje.numero} · ${eje.nombre}`}
      title="Resumen de pasos"
      accentColor={theme.color}
      icon={<EjeIcon numero={eje.numero} className="h-12 w-12 md:h-14 md:w-14" />}
      footer={
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <ProtocolStepsPdfActions {...pdfProps} variant="footer" />
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-md bg-ds-navy-900 px-8 text-sm font-bold text-white hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none"
          >
            Cerrar
          </button>
        </div>
      }
    >
      <div className="border-b border-ds-n-200 px-5 pb-4 md:px-7">
        <p className="text-base font-bold leading-6 text-ds-navy-900 md:text-lg md:leading-[26px]">{protocolTitle}</p>
        <div className="mt-4 flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium text-ds-n-900">
            {completed} / {total} pasos completados
          </p>
          <p className="text-xl font-bold text-ds-navy-900">{percent}%</p>
        </div>
        <SegmentedBar total={total} completed={completed} color={theme.color} className="mt-2" />
        <p className="mt-3 text-sm leading-5 text-ds-n-700">
          Tocá el círculo de un paso para marcarlo como completado o reabrirlo. Los pasos se habilitan en orden.
        </p>
      </div>

      <ol className="list-none px-5 md:px-7">
        {entries.map((entry, index) => {
          const isDone = Boolean(completedSteps[entry.id]);
          const isCurrent = index === currentIndex;
          const actions = Array.isArray(entry.step.acciones) ? entry.step.acciones : [];
          return (
            <li key={entry.id} className="flex gap-4 border-b border-ds-n-200 py-4 last:border-b-0">
              <button
                type="button"
                onClick={() => onToggleStep(entry.id)}
                disabled={!isDone && !isCurrent}
                aria-pressed={isDone}
                aria-label={
                  isDone
                    ? `Paso ${entry.step.paso} completado. Reabrir este paso y los siguientes`
                    : isCurrent
                    ? `Marcar el paso ${entry.step.paso} como completado`
                    : `Paso ${entry.step.paso} bloqueado: se desbloquea al completar el anterior`
                }
                title={isDone ? "Reabrir este paso" : isCurrent ? "Marcar como completado" : "Bloqueado"}
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ds-navy-900 text-sm font-bold focus-visible:shadow-ds-focus focus-visible:outline-none enabled:hover:brightness-95 disabled:cursor-not-allowed"
                style={
                  isDone
                    ? { backgroundColor: theme.color, color: theme.on }
                    : isCurrent
                    ? { backgroundColor: "#fff", color: "var(--ds-navy-900)", boxShadow: "0 0 0 3px #fff, 0 0 0 5px var(--ds-navy-900)" }
                    : { backgroundColor: "#fff", color: "var(--ds-navy-900)" }
                }
              >
                {isDone ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : isCurrent ? <span aria-hidden="true">{entry.step.paso}</span> : <Lock size={16} strokeWidth={2} aria-hidden="true" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base font-bold leading-6 text-ds-navy-900">Paso {entry.step.paso}</p>
                  <p
                    className={`shrink-0 text-xs font-bold leading-5 ${
                      isDone ? "text-ds-green-800" : isCurrent ? "text-ds-navy-900" : "text-ds-n-700"
                    }`}
                  >
                    {isDone ? "Completado" : isCurrent ? "Paso actual" : "Bloqueado"}
                  </p>
                </div>
                <p className={`mt-1 text-base leading-6 ${isDone || isCurrent ? "text-ds-n-900" : "text-ds-n-700"}`}>{entry.step.descripcion}</p>
                {actions.length ? (
                  <>
                    <p className="mt-3 text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Acciones</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-base leading-6 text-ds-n-900 marker:text-ds-navy-900">
                      {actions.map((action, actionIndex) => (
                        <li key={actionIndex}>{String(action)}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {!total ? (
        <p className="flex items-center gap-2 px-7 py-6 text-base text-ds-n-700">
          <ListChecks size={20} aria-hidden="true" /> Este título no tiene pasos para resumir.
        </p>
      ) : null}
    </Sheet>
  );
}
