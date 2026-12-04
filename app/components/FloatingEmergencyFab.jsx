"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Phone, X } from "lucide-react";
import { quickAccess as defaultQuickAccess } from "../data/home";
import BackToTopButton from "./BackToTopButton";
import CallConfirmDialog from "./CallConfirmDialog";
import QuickAccessPanel, { QUICK_ACCESS_PANEL_ID } from "./QuickAccessPanel";

const MOBILE_QUERY = "(max-width: 767px)";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return isMobile;
}

// showBackToTop: agrega "Volver arriba" sobre el FAB (páginas de lectura larga).
// raised: lleva la columna por encima de las hojas modales (z-110) para que Emergencia siga a mano;
// onOpen avisa al abrir el acceso rápido para que la página cierre su hoja.
export default function FloatingEmergencyFab({ quickAccess = defaultQuickAccess, showBackToTop = false, raised = false, onOpen }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmation, setConfirmation] = useState(null); // null | "911" | "medica" | "dae"
  const quickAccessItems = Array.isArray(quickAccess) ? quickAccess : defaultQuickAccess;
  const confirmationItem = quickAccessItems.find((item) => item.id === confirmation) ?? null;

  const fabRef = useRef(null);
  const panelRef = useRef(null);
  const confirmTriggerRef = useRef(null);
  const isMobile = useIsMobile();

  const closePanel = useCallback((returnFocus) => {
    setConfirmation(null);
    setPanelOpen(false);
    if (returnFocus) fabRef.current?.focus();
  }, []);

  const openConfirmation = (id, trigger) => {
    confirmTriggerRef.current = trigger;
    setConfirmation(id);
  };

  const closeConfirmation = useCallback(() => {
    setConfirmation(null);
    confirmTriggerRef.current?.focus();
  }, []);

  // Al llamar: el enlace tel: abre el marcador; se cierra todo en el siguiente tick para no desmontar el enlace antes de que navegue.
  const handleCall = () => {
    window.setTimeout(() => closePanel(true), 0);
  };

  // Único punto de cierre por Escape: primero la confirmación, después el panel.
  useEffect(() => {
    if (!panelOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (confirmation) closeConfirmation();
      else closePanel(true);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [panelOpen, confirmation, closeConfirmation, closePanel]);

  // Desktop: clic fuera del panel lo cierra (en mobile lo resuelve el fondo atenuado).
  useEffect(() => {
    if (!panelOpen || confirmation || isMobile) return undefined;

    const onPointerDown = (event) => {
      if (panelRef.current?.contains(event.target) || fabRef.current?.contains(event.target)) return;
      closePanel(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [panelOpen, confirmation, isMobile, closePanel]);

  // Mobile: sin scroll de fondo mientras la hoja o la confirmación están abiertas.
  const lockScroll = isMobile && (panelOpen || confirmation !== null);
  useEffect(() => {
    if (!lockScroll) return undefined;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
    };
  }, [lockScroll]);

  return (
    <>
      {panelOpen ? (
        <QuickAccessPanel
          items={quickAccessItems}
          panelRef={panelRef}
          onSelect={openConfirmation}
          onClose={closePanel}
          onNavigate={() => closePanel(false)}
        />
      ) : null}

      {confirmationItem ? (
        <CallConfirmDialog item={confirmationItem} onCancel={closeConfirmation} onCall={handleCall} />
      ) : null}

      {/* Columna fija: Volver arriba (opcional) encima del FAB, separados 12px */}
      <div
        className={`pointer-events-none fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 flex flex-col items-end gap-3 md:bottom-8 md:right-8 ${
          raised ? "z-[120]" : "z-40"
        }`}
      >
        {showBackToTop ? <BackToTopButton hidden={panelOpen || raised} /> : null}
        {/* Halo estático (::before) a 5px del botón; se oculta al presionar, con foco y con el panel abierto */}
        <button
          ref={fabRef}
          className="pointer-events-auto relative flex h-14 w-14 items-center justify-center rounded-full bg-ds-red-700 text-ds-white shadow-[0_4px_12px_rgba(33,38,81,0.14)] transition-[background-color,box-shadow] duration-150 before:pointer-events-none before:absolute before:-inset-[5px] before:rounded-full before:border-2 before:border-ds-red-700 before:opacity-[0.28] before:transition-opacity before:duration-150 before:content-[''] hover:bg-ds-red-800 hover:shadow-[0_12px_32px_rgba(33,38,81,0.18)] hover:before:opacity-[0.42] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#FFFFFF,0_0_0_5px_var(--ds-blue-600)] focus-visible:before:opacity-0 active:scale-[0.97] active:bg-ds-red-900 active:shadow-[0_1px_2px_rgba(33,38,81,0.2)] active:before:opacity-0 aria-expanded:before:opacity-0 motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:active:scale-100 md:w-auto md:gap-[10px] md:px-5"
          aria-label={panelOpen ? "Cerrar acceso rápido" : "Emergencia: abrir acceso rápido"}
          aria-haspopup="dialog"
          aria-expanded={panelOpen}
          aria-controls={QUICK_ACCESS_PANEL_ID}
          onClick={() => {
            if (panelOpen) {
              closePanel(false);
              return;
            }
            onOpen?.();
            setPanelOpen(true);
          }}
          type="button"
        >
          {panelOpen ? (
            <X size={28} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Phone size={28} strokeWidth={2} aria-hidden="true" />
          )}
          <span className="sr-only text-base font-bold leading-none md:not-sr-only">{panelOpen ? "Cerrar" : "Emergencia"}</span>
        </button>
      </div>
    </>
  );
}
