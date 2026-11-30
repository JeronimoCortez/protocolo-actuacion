"use client";

import { Info } from "lucide-react";
import { useEffect, useState } from "react";
import { DAE_SCHEDULE, formatScheduleTime, isDaeOpen } from "../lib/daeSchedule";
import { ClockIcon, PhoneIcon } from "./icons";

const OPEN_TIME = formatScheduleTime(DAE_SCHEDULE.open);
const SCHEDULE_LABEL = `${OPEN_TIME} a ${formatScheduleTime(DAE_SCHEDULE.close)} hs`;

function ScheduleStatus({ isOpen }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-2 rounded px-2 text-sm font-semibold leading-5 ${
        isOpen ? "bg-ds-green-100 text-ds-green-700" : "bg-ds-amber-100 text-ds-amber-800"
      }`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${isOpen ? "bg-ds-green-600" : "bg-ds-amber-400"}`} aria-hidden="true" />
      {isOpen ? "Abierto ahora" : `Cerrado · abre ${OPEN_TIME}`}
    </span>
  );
}

export default function DaeCentralCard({ className = "" }) {
  // null hasta hidratar: antes solo se muestra el horario, sin estado, para no generar diferencias con el HTML del servidor.
  const [isOpen, setIsOpen] = useState(null);

  useEffect(() => {
    const update = () => setIsOpen(isDaeOpen(new Date()));
    update();
    const intervalId = window.setInterval(update, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <aside
      className={`relative overflow-hidden rounded-lg border border-ds-n-200 bg-white p-6 shadow-ds-card before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-ds-navy-900 ${className}`.trim()}
      aria-label="Contacto DAE Central"
    >
      <h3 className="text-2xl font-bold leading-[30px] tracking-normal text-ds-navy-900">DAE Central</h3>
      <p className="text-sm leading-5 text-ds-n-600">Dirección de Acompañamiento Escolar</p>

      <div className="mt-4 flex flex-wrap items-center gap-[14px]">
        {/* aria-live se agrega junto con el primer estado, así solo se anuncian los cambios posteriores */}
        <span aria-live={isOpen === null ? undefined : "polite"}>
          {isOpen === null ? null : <ScheduleStatus isOpen={isOpen} />}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm leading-5 text-ds-n-600">
          <ClockIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          {SCHEDULE_LABEL}
        </span>
      </div>

      {isOpen === false ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-ds-amber-100 p-3">
          <Info className="h-5 w-5 shrink-0 text-ds-amber-800" aria-hidden="true" />
          <p className="text-sm font-semibold leading-5 text-ds-amber-800">
            <span className="block">Fuera de horario de atención.</span>
            <span className="block">Ante una emergencia llamá al 911.</span>
          </p>
        </div>
      ) : null}

      <div className="my-4 h-px bg-ds-n-200" />

      <p className="text-sm leading-5 text-ds-n-600">Teléfono</p>
      <p className="mt-1 text-[32px] font-bold leading-none text-ds-navy-900">4231473</p>

      <a
        href="tel:4231473"
        aria-label="Llamar a DAE al 4231473"
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ds-navy-900 text-base font-semibold text-white transition-colors hover:bg-ds-navy-800 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[0.5px] focus-visible:outline-ds-blue-600"
      >
        <PhoneIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
        Llamar ahora
      </a>

      <p className="mt-4 text-sm leading-5 text-ds-n-600">
        Centro de coordinación para situaciones de emergencia. Reporte inmediatamente cualquier situación crítica.
      </p>
    </aside>
  );
}
