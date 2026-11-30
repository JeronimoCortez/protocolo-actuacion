"use client";

import { useEffect, useRef } from "react";
import { BriefcaseMedical, Building2, Clock, PhoneCall, TriangleAlert } from "lucide-react";
import { trapTabKey } from "../lib/focusTrap";
import { DAE_SCHEDULE_LABEL, useDaeStatus } from "../lib/daeSchedule";
import DaeStatusPill from "./DaeStatusPill";
import { ACCENT_COLORS, CloseButton } from "./QuickAccessPanel";

const TITLE_ID = "call-confirm-title";
const DESCRIPTION_ID = "call-confirm-description";

const FOCUS_RING = "focus-visible:outline-none focus-visible:shadow-ds-focus";

const CONFIRM_CONTENT = {
  "911": {
    Icon: PhoneCall,
    title: "¿Querés llamar al 911?",
    description: "Policía y servicios de emergencia. Usalo ante una situación de riesgo real.",
    numberLabel: "Número de emergencias",
    callClass: "bg-ds-red-600 hover:bg-ds-red-700",
  },
  medica: {
    Icon: BriefcaseMedical,
    title: "¿Querés llamar a Emergencia Médica?",
    description: "Te comunica con el 911 para pedir ambulancia o asistencia médica.",
    numberLabel: "Número de emergencias",
    callClass: "bg-ds-green-700 hover:bg-ds-green-800",
  },
  dae: {
    Icon: Building2,
    title: "¿Querés llamar a DAE?",
    description: "Dirección de Acompañamiento Escolar.",
    numberLabel: "Teléfono DAE Central",
    callClass: "bg-ds-navy-900 hover:bg-ds-navy-950",
  },
};

const ACTION_BASE = `flex w-full items-center justify-center gap-2 rounded-md text-[17px] font-bold leading-none transition-colors duration-150 motion-reduce:transition-none ${FOCUS_RING}`;
const PRIMARY_BASE = `${ACTION_BASE} h-14 text-white`;
const SECONDARY_BASE = `${ACTION_BASE} h-[54px] border-2 bg-white`;

export default function CallConfirmDialog({ item, onCancel, onCall }) {
  const dialogRef = useRef(null);
  const callRef = useRef(null);
  const isDaeOpen = useDaeStatus();

  const content = CONFIRM_CONTENT[item.id] ?? CONFIRM_CONTENT["911"];
  const { Icon } = content;
  const isDae = item.id === "dae";
  const isDaeClosed = isDae && isDaeOpen === false;

  // Al abrir, el foco queda en "Llamar ahora"
  useEffect(() => {
    callRef.current?.focus();
  }, []);

  return (
    <>
      {/* Fondo atenuado: cubre el panel y el header; tocarlo cancela */}
      <div
        className="fixed inset-0 z-[60] animate-fade-in-instant bg-[color-mix(in_srgb,var(--ds-navy-900)_60%,transparent)] motion-safe:animate-fade-in"
        aria-hidden="true"
        onClick={onCancel}
      />

      <div className="pointer-events-none fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-4">
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={TITLE_ID}
          aria-describedby={DESCRIPTION_ID}
          onKeyDown={(event) => trapTabKey(event, dialogRef.current)}
          style={{ "--accent": ACCENT_COLORS[item.accent] }}
          className="pointer-events-auto relative max-h-[100dvh] w-full animate-fade-in-instant overflow-y-auto rounded-t-2xl bg-white px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-8 font-sans shadow-ds-raised before:absolute before:inset-x-0 before:top-0 before:h-1.5 before:bg-[var(--accent)] before:content-[''] motion-safe:animate-sheet-up md:w-[460px] md:rounded-lg md:p-8 md:pt-[38px] motion-safe:md:animate-dialog-in"
        >
          {/* Asa de la hoja mobile */}
          <span className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-ds-n-300 md:hidden" aria-hidden="true" />

          <div className="flex items-start justify-between gap-3">
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white"
              aria-hidden="true"
            >
              <Icon size={32} strokeWidth={2} />
            </span>
            <CloseButton label="Cancelar llamada" onClick={onCancel} />
          </div>

          <h2 id={TITLE_ID} className="mt-6 text-2xl font-bold leading-[30px] tracking-normal text-ds-navy-900">
            {content.title}
          </h2>
          <p id={DESCRIPTION_ID} className="mt-3 text-base leading-6 text-ds-n-700">
            {content.description}
          </p>

          <div className={`mt-6 rounded-lg bg-ds-navy-100 p-4 ${isDae && isDaeOpen !== null ? "min-h-[144px]" : "min-h-[100px]"}`}>
            <p className="text-sm font-medium leading-5 text-ds-n-700">{content.numberLabel}</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="text-5xl font-bold leading-[52px] text-ds-navy-900">{item.number}</p>
              <PhoneCall size={24} strokeWidth={2} className="shrink-0 text-ds-navy-900" aria-hidden="true" />
            </div>
            {isDae ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {isDaeOpen !== null ? <DaeStatusPill isOpen={isDaeOpen} /> : null}
                <span className="inline-flex items-center gap-1.5 text-sm font-medium leading-5 text-ds-n-700">
                  <Clock size={16} strokeWidth={2} aria-hidden="true" />
                  {DAE_SCHEDULE_LABEL}
                </span>
              </div>
            ) : null}
          </div>

          {isDaeClosed ? (
            <div className="mt-4 flex items-start gap-3 rounded-lg bg-ds-amber-100 px-4 py-3">
              <TriangleAlert size={24} strokeWidth={2} className="shrink-0 text-ds-amber-800" aria-hidden="true" />
              <p className="text-[15px] font-semibold leading-[22px] text-ds-amber-800">
                DAE está fuera de horario de atención. Si se trata de una emergencia, llamá al 911.
              </p>
            </div>
          ) : null}

          <a
            ref={callRef}
            href={item.href}
            onClick={onCall}
            aria-label={`Llamar ahora al ${item.number}`}
            className={`${PRIMARY_BASE} mt-6 ${content.callClass}`}
          >
            <PhoneCall size={24} strokeWidth={2} aria-hidden="true" />
            Llamar ahora
          </a>

          {isDaeClosed ? (
            <a
              href="tel:911"
              onClick={onCall}
              className={`${SECONDARY_BASE} mt-3 border-ds-red-600 text-ds-red-700 hover:bg-ds-red-50`}
            >
              <TriangleAlert size={24} strokeWidth={2} aria-hidden="true" />
              Es una emergencia: llamar al 911
            </a>
          ) : null}

          <button
            type="button"
            onClick={onCancel}
            className={`${SECONDARY_BASE} mt-3 border-ds-navy-900 text-ds-navy-900 hover:bg-ds-navy-100`}
          >
            Cancelar
          </button>

          <p className="mt-4 hidden items-center justify-center gap-2 text-[13px] font-medium leading-5 text-ds-n-600 md:flex">
            <kbd className="rounded border border-ds-n-300 bg-ds-navy-100 px-1.5 py-0.5 font-sans text-[13px] font-bold leading-4 text-ds-n-700">
              Esc
            </kbd>
            para cancelar
          </p>
        </div>
      </div>
    </>
  );
}
