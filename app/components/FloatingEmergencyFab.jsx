"use client";

import { useState } from "react";
import { Phone, X } from "lucide-react";
import { AlertCircleIcon, GlobeIcon, MedicalIcon, PhoneIcon, XIcon } from "./icons";
import { quickAccess as defaultQuickAccess } from "../data/home";

function QuickAccessIcon({ icon }) {
  if (icon === "medical") return <MedicalIcon className="h-4 w-4 text-white" />;
  if (icon === "phone") return <PhoneIcon className="h-4 w-4 text-white" />;
  if (icon === "globe") return <GlobeIcon className="h-4 w-4 text-white" />;
  return <AlertCircleIcon className="h-4 w-4 text-white" />;
}

export default function FloatingEmergencyFab({ quickAccess = defaultQuickAccess }) {
  const [isFabOpen, setIsFabOpen] = useState(false);
  const quickAccessItems = Array.isArray(quickAccess) ? quickAccess : defaultQuickAccess;

  return (
    <div className="fixed bottom-[calc(24px+env(safe-area-inset-bottom))] right-6 z-[100] flex flex-col items-end gap-3">
      {isFabOpen && (
        <div
          id="fab-menu"
          role="dialog"
          aria-label="Acceso rápido"
          aria-modal="true"
          className="flex w-[260px] animate-slide-up flex-col gap-2 rounded-2xl border border-[oklch(0.25_0.02_250)] bg-[oklch(0.15_0.02_250)] p-5 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.5)]"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[0.95rem] font-bold text-white">Acceso rápido</span>
            <button
              className="flex h-6 w-6 items-center justify-center rounded bg-[oklch(0.25_0.02_250)] text-base font-light text-[oklch(0.7_0_0)] transition hover:bg-[oklch(0.3_0.02_250)] hover:text-white"
              aria-label="Cerrar"
              onClick={() => setIsFabOpen(false)}
              type="button"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          {quickAccessItems.map((item) => {
            if (item.disabled) {
              return (
                <button
                  key={item.label}
                  type="button"
                  title="Sección en desarrollo"
                  className={`flex w-full cursor-not-allowed items-center gap-3 rounded-[0.65rem] px-4 py-3 text-left text-sm font-semibold ${item.colorClass}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${item.iconBgClass}`}>
                    <QuickAccessIcon icon={item.icon} />
                  </span>
                  {item.label}
                </button>
              );
            }

            return (
              <a
                key={item.label}
                href={item.href}
                className={`flex w-full items-center gap-3 rounded-[0.65rem] px-4 py-3 text-left text-sm font-semibold transition hover:scale-[0.98] hover:opacity-85 ${item.colorClass}`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${item.iconBgClass}`}>
                  <QuickAccessIcon icon={item.icon} />
                </span>
                {item.label}
              </a>
            );
          })}
        </div>
      )}

      {/* Halo estático (::before) a 5px del botón; se oculta al presionar, con foco y con el panel abierto */}
      <button
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ds-red-700 text-ds-white shadow-[0_4px_12px_rgba(33,38,81,0.14)] transition-[background-color,box-shadow] duration-150 before:pointer-events-none before:absolute before:-inset-[5px] before:rounded-full before:border-2 before:border-ds-red-700 before:opacity-[0.28] before:transition-opacity before:duration-150 before:content-[''] hover:bg-ds-red-800 hover:shadow-[0_12px_32px_rgba(33,38,81,0.18)] hover:before:opacity-[0.42] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#FFFFFF,0_0_0_5px_var(--ds-blue-600)] focus-visible:before:opacity-0 active:scale-[0.97] active:bg-ds-red-900 active:shadow-[0_1px_2px_rgba(33,38,81,0.2)] active:before:opacity-0 aria-expanded:before:opacity-0 motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:active:scale-100 md:w-auto md:gap-[10px] md:px-5"
        aria-label={isFabOpen ? "Cerrar acceso rápido" : "Emergencia: abrir acceso rápido"}
        aria-expanded={isFabOpen}
        aria-controls="fab-menu"
        onClick={() => setIsFabOpen((prev) => !prev)}
        type="button"
      >
        {isFabOpen ? (
          <X size={28} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Phone size={28} strokeWidth={2} aria-hidden="true" />
        )}
        <span className="sr-only text-base font-bold leading-none md:not-sr-only">{isFabOpen ? "Cerrar" : "Emergencia"}</span>
      </button>
    </div>
  );
}
