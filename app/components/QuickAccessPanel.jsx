"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, BookUser, BriefcaseMedical, Building2, Clock, PhoneCall, X } from "lucide-react";
import { trapTabKey } from "../lib/focusTrap";
import { useDaeStatus } from "../lib/daeSchedule";
import DaeStatusPill, { daeStatusText } from "./DaeStatusPill";

export const QUICK_ACCESS_PANEL_ID = "fab-menu";
const TITLE_ID = "quick-access-title";

export const ACCENT_COLORS = {
  red: "var(--ds-red-600)",
  green: "var(--ds-green-700)",
  blue: "var(--ds-blue-600)",
  slate: "var(--ds-n-700)",
};

const ROW_ICONS = {
  "911": PhoneCall,
  medica: BriefcaseMedical,
  dae: Building2,
  recursos: BookUser,
};

const FOCUS_RING = "focus-visible:outline-none focus-visible:shadow-ds-focus";
const ROW_BASE = `flex w-full items-center gap-3 rounded-lg bg-white px-3 text-left font-sans transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${FOCUS_RING}`;
const ROW_DEFAULT = `${ROW_BASE} border-[1.5px] border-ds-n-200 hover:border-[var(--accent)] hover:shadow-ds-row-hover`;

export function CloseButton({ label, onClick, buttonRef }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors duration-150 hover:bg-ds-navy-50 motion-reduce:transition-none ${FOCUS_RING}`}
    >
      <X size={20} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

function IconBox({ Icon, size, iconSize, className }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-md text-white ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon size={iconSize} strokeWidth={2} />
    </span>
  );
}

function CallRow({ item, isDaeOpen, onSelect, rowRef }) {
  const Icon = ROW_ICONS[item.id] ?? PhoneCall;
  const isPrimary = item.id === "911";
  const isDae = item.id === "dae";
  const hasStatus = isDae && isDaeOpen !== null;
  const ariaLabel = [item.label, item.description, hasStatus ? daeStatusText(isDaeOpen) : null].filter(Boolean).join(", ");

  return (
    <button
      ref={rowRef}
      type="button"
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      onClick={(event) => onSelect(item.id, event.currentTarget)}
      style={{ "--accent": ACCENT_COLORS[item.accent] }}
      className={
        isPrimary
          ? `${ROW_BASE} h-[86px] border-2 border-ds-red-200 bg-ds-red-50 hover:border-ds-red-600 hover:shadow-ds-card`
          : `${ROW_DEFAULT} ${isDae ? "min-h-[102px] py-3" : "min-h-[70px] py-[11px]"}`
      }
    >
      {isPrimary ? (
        <IconBox Icon={Icon} size={56} iconSize={28} className="bg-ds-red-600" />
      ) : (
        <IconBox Icon={Icon} size={48} iconSize={24} className={isDae ? "bg-ds-blue-600" : "bg-ds-green-700"} />
      )}

      <span className="min-w-0 flex-1">
        <span
          className={`block text-ds-navy-900 ${isPrimary ? "text-[19px] font-bold leading-6" : "text-[17px] font-semibold leading-[22px]"}`}
        >
          {item.label}
        </span>
        {isDae ? (
          <>
            <span className="mt-0.5 flex items-center gap-1.5 text-sm leading-5 text-ds-n-600">
              <Clock size={14} strokeWidth={2} aria-hidden="true" />
              {item.description}
            </span>
            {hasStatus ? (
              <span className="mt-1.5 block">
                <DaeStatusPill isOpen={isDaeOpen} />
              </span>
            ) : null}
          </>
        ) : (
          <span className="mt-0.5 block text-sm leading-5 text-ds-n-600">{item.description}</span>
        )}
      </span>

      <span className={`shrink-0 font-bold text-ds-navy-900 ${isPrimary ? "text-2xl leading-none" : "text-[19px] leading-none"}`}>
        {item.number}
      </span>
    </button>
  );
}

function LinkRow({ item, onNavigate }) {
  const Icon = ROW_ICONS[item.id] ?? BookUser;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-label={`${item.label}, ${item.description}`}
      style={{ "--accent": ACCENT_COLORS[item.accent] }}
      className={`${ROW_DEFAULT} min-h-[62px] py-[7px]`}
    >
      <IconBox Icon={Icon} size={48} iconSize={24} className="bg-ds-n-700" />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold leading-[22px] text-ds-navy-900">{item.label}</span>
        <span className="mt-0.5 block text-sm leading-5 text-ds-n-600">{item.description}</span>
      </span>
      <ArrowRight size={24} strokeWidth={2} className="shrink-0 text-ds-navy-900" aria-hidden="true" />
    </Link>
  );
}

export default function QuickAccessPanel({ items, panelRef, onSelect, onClose, onNavigate }) {
  const firstRowRef = useRef(null);
  const isDaeOpen = useDaeStatus();
  const callItems = items.filter((item) => item.href?.startsWith("tel:"));
  const linkItems = items.filter((item) => !item.href?.startsWith("tel:"));

  // Al abrir, el foco pasa a la primera fila ("Llamar 911")
  useEffect(() => {
    firstRowRef.current?.focus();
  }, []);

  return (
    <>
      {/* Mobile: fondo atenuado bajo la hoja (desktop no lleva fondo) */}
      <div
        className="fixed inset-0 z-50 animate-fade-in-instant bg-[color-mix(in_srgb,var(--ds-navy-900)_60%,transparent)] motion-safe:animate-fade-in md:hidden"
        aria-hidden="true"
        onClick={() => onClose(true)}
      />

      <div
        ref={panelRef}
        id={QUICK_ACCESS_PANEL_ID}
        role="dialog"
        aria-labelledby={TITLE_ID}
        onKeyDown={(event) => trapTabKey(event, event.currentTarget)}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] animate-fade-in-instant overflow-y-auto rounded-t-2xl border border-ds-n-200 bg-white px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-8 font-sans shadow-ds-raised before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-ds-red-600 before:content-[''] motion-safe:animate-sheet-up md:inset-x-auto md:bottom-[108px] md:right-8 md:w-[380px] md:rounded-lg md:p-4 md:pt-5 motion-safe:md:animate-popover-in"
      >
        {/* Asa de la hoja mobile */}
        <span className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-ds-n-300 md:hidden" aria-hidden="true" />

        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id={TITLE_ID} className="text-[22px] font-bold leading-7 text-ds-navy-900 md:text-xl md:leading-[26px]">
              Acceso rápido
            </h2>
            <p className="mt-0.5 text-sm leading-5 text-ds-n-600">Llamadas y contactos de emergencia</p>
          </div>
          <CloseButton label="Cerrar acceso rápido" onClick={() => onClose(true)} />
        </div>

        <div className="flex flex-col gap-2.5">
          {callItems.map((item, index) => (
            <CallRow
              key={item.id}
              item={item}
              isDaeOpen={isDaeOpen}
              onSelect={onSelect}
              rowRef={index === 0 ? firstRowRef : undefined}
            />
          ))}
        </div>

        {linkItems.length > 0 ? (
          <>
            <div className="my-4 h-px bg-ds-n-200" aria-hidden="true" />
            <div className="flex flex-col gap-2.5">
              {linkItems.map((item) => (
                <LinkRow key={item.id} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
