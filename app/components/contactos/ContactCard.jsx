"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  Copy,
  Cross,
  ExternalLink,
  Globe,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Siren,
} from "lucide-react";
import DaeStatusPill from "../DaeStatusPill";
import DetailValue from "./DetailValue";
import { EMAIL_KEYS, HIDDEN_DETAIL_KEYS, LINK_KEYS, PHONE_KEYS, getDetailLabel } from "../../lib/contactos";
import { useDaeStatus } from "../../lib/daeSchedule";

const FOCUS = "focus-visible:shadow-ds-focus focus-visible:outline-none";

// Estilos por variante: reposo, hover (2px sin mover contenido vía shadow-ds-hover + --accent) y presionado.
const VARIANTS = {
  default: {
    accent: "var(--ds-navy-900)",
    card: "border border-ds-n-200 bg-white hover:border-ds-navy-900 hover:shadow-ds-hover has-[[data-card-toggle]:active]:bg-ds-navy-100",
    tile: "bg-ds-navy-100 text-ds-navy-900",
    eyebrow: "text-ds-n-700",
    name: "text-ds-navy-900",
    value: "text-ds-navy-900",
    call: "bg-ds-navy-900 hover:bg-ds-navy-800 active:bg-ds-navy-950",
  },
  dae: {
    accent: "var(--ds-navy-900)",
    eyebrowText: "Contacto crítico",
    Icon: Building2,
    alwaysOpen: true,
    card: "border-2 border-l-[6px] border-ds-navy-900 bg-white hover:shadow-ds-card has-[[data-card-toggle]:active]:bg-ds-navy-100",
    tile: "bg-ds-navy-900 text-white",
    eyebrow: "text-ds-navy-700",
    name: "text-ds-navy-900",
    value: "text-ds-navy-900",
    call: "bg-ds-navy-900 hover:bg-ds-navy-800 active:bg-ds-navy-950",
  },
  emergencias: {
    accent: "var(--ds-red-600)",
    eyebrowText: "Emergencias",
    Icon: Siren,
    card: "border-2 border-l-[6px] border-ds-red-600 bg-ds-red-50 hover:shadow-ds-card has-[[data-card-toggle]:active]:bg-ds-red-100",
    tile: "bg-ds-red-600 text-white",
    eyebrow: "text-ds-red-700",
    name: "text-ds-red-700",
    value: "text-ds-red-700",
    call: "bg-ds-red-600 hover:bg-ds-red-700 active:bg-ds-red-800",
  },
};

const HEALTH_PATTERN = /hospital|salud|infanto|cpaa|atenci[oó]n primaria/i;

// Icono del tile: destacados por variante; salud → cruz; web → globo; resto → edificio.
function getContactIcon(contact, variant) {
  if (variant.Icon) return variant.Icon;
  if (HEALTH_PATTERN.test(contact.name)) return Cross;
  if (contact.primaryAccess.kind === "link") return Globe;
  return Building2;
}

function getDetailIcon(key) {
  const normalizedKey = String(key).toLowerCase();
  if (normalizedKey === "whatsapp") return MessageCircle;
  if (PHONE_KEYS.has(normalizedKey)) return Phone;
  if (EMAIL_KEYS.has(normalizedKey)) return Mail;
  if (LINK_KEYS.has(normalizedKey) || normalizedKey.startsWith("enlace")) return Globe;
  if (normalizedKey === "direccion" || normalizedKey === "georreferencia") return MapPin;
  if (normalizedKey === "atencion" || normalizedKey === "horario") return Clock;
  return Info;
}

function isEmptyValue(value) {
  return value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Respaldo para navegadores sin Clipboard API (o sin permiso)
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ value, label }) {
  const [status, setStatus] = useState("idle");
  const timerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const ok = await copyText(value);
    setStatus(ok ? "copied" : "error");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
  };

  const copied = status === "copied";

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label}
        title={copied ? "Copiado" : label}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors motion-reduce:transition-none ${FOCUS} ${
          copied
            ? "border-ds-green-700 bg-ds-green-100 text-ds-green-700"
            : "border-ds-n-300 bg-white text-ds-navy-900 hover:border-ds-navy-900 hover:bg-ds-navy-50 active:bg-ds-navy-100"
        }`}
      >
        {copied ? <Check size={20} strokeWidth={2.25} aria-hidden="true" /> : <Copy size={20} strokeWidth={2} aria-hidden="true" />}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copiado" : status === "error" ? "No se pudo copiar" : ""}
      </span>
    </>
  );
}

function PrimaryValue({ contact, variant }) {
  const { kind, display } = contact.primaryAccess;

  if (kind === "phone") {
    return (
      <p className="flex min-w-0 items-center gap-2">
        <span className={`text-[22px] font-bold leading-7 tabular-nums md:text-2xl md:leading-8 ${variant.value}`}>{display}</span>
        {contact.extraPhones > 0 ? (
          <span className="shrink-0 rounded-full bg-ds-navy-100 px-2 py-0.5 text-sm font-bold leading-5 text-ds-navy-900">
            +{contact.extraPhones} más
            <span className="sr-only"> {contact.extraPhones === 1 ? "teléfono" : "teléfonos"}</span>
          </span>
        ) : null}
      </p>
    );
  }

  if (kind === "email" || kind === "link") {
    const Icon = kind === "email" ? Mail : Globe;
    return (
      <p className={`flex min-w-0 items-center gap-2 text-[15px] font-semibold leading-6 ${variant.value}`} title={display}>
        <Icon size={18} strokeWidth={2} aria-hidden="true" className="shrink-0 text-ds-n-600" />
        <span className="truncate">{display}</span>
      </p>
    );
  }

  return (
    <p className="inline-flex h-11 items-center gap-2 rounded-md bg-ds-navy-100 px-4 text-sm font-semibold leading-5 text-ds-n-600" aria-disabled="true">
      <CircleAlert size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      Sin dato principal
    </p>
  );
}

function PrimaryActions({ contact, variant }) {
  const { kind, label, href, display } = contact.primaryAccess;
  if (kind === "none") return null;

  const secondary = `inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-[15px] font-bold leading-5 text-ds-navy-900 transition-colors hover:bg-ds-navy-100 active:bg-ds-n-200 motion-reduce:transition-none md:flex-none ${FOCUS}`;

  let action;
  let copyLabel;
  let copyValue = label;
  if (kind === "phone") {
    copyLabel = `Copiar número ${label}`;
    action = (
      <a
        href={href}
        aria-label={`Llamar a ${contact.name}, ${label}`}
        className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md px-5 text-[15px] font-bold leading-5 text-white transition-colors motion-reduce:transition-none md:flex-none ${variant.call} ${FOCUS}`}
      >
        <PhoneCall size={20} strokeWidth={2} aria-hidden="true" />
        Llamar
      </a>
    );
  } else if (kind === "email") {
    copyLabel = `Copiar correo ${label}`;
    action = (
      <a href={href} aria-label={`Escribir a ${contact.name}, ${label}`} className={secondary}>
        <Mail size={20} strokeWidth={2} aria-hidden="true" />
        Escribir
      </a>
    );
  } else {
    copyLabel = `Copiar enlace ${href}`;
    copyValue = href;
    action = (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${display} (se abre en otra pestaña)`} className={secondary}>
        <ExternalLink size={20} strokeWidth={2} aria-hidden="true" />
        Abrir
      </a>
    );
  }

  return (
    <div className="flex w-full shrink-0 items-center gap-2 md:w-auto">
      {action}
      <CopyButton value={copyValue} label={copyLabel} />
    </div>
  );
}

function DaeStatus() {
  const isOpen = useDaeStatus();
  if (isOpen === null) return null;
  return (
    <span className="mt-2 block">
      <DaeStatusPill isOpen={isOpen} />
    </span>
  );
}

// Tarjeta de contacto. showCategory: muestra el contexto (subtítulo) como eyebrow; solo en búsqueda global.
// headingLevel: nivel del nombre (3 en listas planas, 4 bajo un encabezado de grupo).
export default function ContactCard({ contact, isOpen, onToggle, showCategory = false, headingLevel = 3 }) {
  const Heading = headingLevel === 4 ? "h4" : "h3";
  const variant = VARIANTS[contact.featured] ?? VARIANTS.default;
  const Icon = getContactIcon(contact, variant);
  const eyebrow = variant.eyebrowText ?? (showCategory ? contact.subtitle : null);
  const detailId = `${contact.id}-detalle`;
  const nameId = `${contact.id}-nombre`;

  const detailEntries = Object.entries(contact.details).filter(([key, value]) => !HIDDEN_DETAIL_KEYS.has(key) && !isEmptyValue(value));
  // Sin desplegable si el único dato es el principal (p. ej. 911)
  const hasDetails = detailEntries.some(([, value]) => String(value).trim() !== contact.primaryAccess.label);
  // DAE Central no se despliega: sus datos se ven siempre (sin repetir el dato principal)
  const alwaysOpen = Boolean(variant.alwaysOpen) && hasDetails;
  const collapsible = hasDetails && !alwaysOpen;
  const expanded = collapsible && isOpen;
  const shownEntries = alwaysOpen
    ? detailEntries.filter(([, value]) => String(value).trim() !== contact.primaryAccess.label)
    : detailEntries;
  // Alto fijo de 140px en desktop; destacados y tarjetas con eyebrow crecen lo necesario
  const heightClass = expanded ? "md:col-span-2" : contact.featured || eyebrow ? "md:min-h-[140px]" : "md:h-[140px]";

  const headerContent = (
    <>
      <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${variant.tile}`}>
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        {eyebrow ? (
          <span className={`block truncate text-sm font-bold uppercase leading-5 tracking-[0.06em] ${variant.eyebrow}`}>{eyebrow}</span>
        ) : null}
        <span id={nameId} className={`block text-base font-semibold leading-[22px] ${variant.name} ${expanded ? "" : "line-clamp-2"}`}>
          {contact.name}
        </span>
        {contact.featured === "dae" ? <DaeStatus /> : null}
      </span>
    </>
  );

  return (
    <article
      // Recibe el foco al cargar más contactos (primera tarjeta nueva)
      data-contact-id={contact.id}
      tabIndex={-1}
      className={`flex flex-col gap-3 rounded-lg p-4 outline-none focus-visible:shadow-ds-focus transition-[box-shadow,border-color,background-color] duration-150 motion-reduce:transition-none md:p-5 ${variant.card} ${heightClass}`}
      style={{ "--accent": variant.accent }}
    >
      <Heading className="m-0">
        {collapsible ? (
          <button
            type="button"
            data-card-toggle
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={detailId}
            className={`-m-1 flex w-[calc(100%+8px)] items-start gap-3 rounded-md p-1 text-left ${FOCUS}`}
          >
            {headerContent}
            <span
              aria-hidden="true"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] bg-white text-ds-navy-900 transition-colors motion-reduce:transition-none ${
                expanded ? "border-ds-navy-900 bg-ds-navy-50" : "border-ds-n-300"
              }`}
            >
              <ChevronDown
                size={20}
                strokeWidth={2}
                className={`transition-transform duration-150 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
              />
            </span>
          </button>
        ) : (
          <span className="flex items-start gap-3">{headerContent}</span>
        )}
      </Heading>

      <div className="mt-auto flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4 md:pl-[52px]">
        <PrimaryValue contact={contact} variant={variant} />
        <PrimaryActions contact={contact} variant={variant} />
      </div>

      {hasDetails ? (
        <div
          id={detailId}
          role={collapsible ? "region" : undefined}
          aria-labelledby={collapsible ? nameId : undefined}
          hidden={collapsible && !expanded}
          className="border-t border-ds-n-200 pt-4"
        >
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {shownEntries.map(([key, value]) => {
              const DetailIcon = getDetailIcon(key);
              return (
                <div key={key} className="flex min-w-0 gap-3">
                  <DetailIcon size={18} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-ds-n-600" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-sm font-bold uppercase leading-5 tracking-[0.06em] text-ds-n-600">{getDetailLabel(key)}</dt>
                    <dd className="mt-0.5 text-[15px] leading-6 text-ds-n-900">
                      <DetailValue value={value} fieldKey={key} />
                    </dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </div>
      ) : null}
    </article>
  );
}
