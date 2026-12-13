"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, CircleCheck, Download, FileDown, Printer, Trash2 } from "lucide-react";
import Sheet from "../protocolos/Sheet";
import SignaturePad from "../protocolos/SignaturePad";
import { INPUT_CLASS, LABEL_CLASS } from "../ProtocolStepsPdfActions";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./AnexoCard";
import {
  ACTA_FILENAME,
  ACTA_USO,
  ACTA_VACIA,
  ESCOLARIDAD,
  HORARIO,
  MODALIDAD,
  NIVEL,
  ORGANISMOS,
  SEXO,
  SI_NO,
} from "../../data/acta";
import { guardarDatosSesion, leerDatosSesion } from "../../lib/datosSesion";

// Formulario online del Anexo I (Acta Ley N.° 9054). Privacidad: los datos (de menores y de posibles delitos)
// viven solo en el estado de este componente; el contenido del acta nunca se guarda ni se envía a ningún servidor.
// El PDF se arma en el navegador. Lo único que se recuerda es la escuela (lib/datosSesion.js, en sessionStorage hasta
// que se cierre la pestaña): se precarga al abrir y se actualiza al generar o imprimir el PDF.

export const TEXTAREA_CLASS = `${INPUT_CLASS.replace("h-12 ", "")} min-h-[120px] py-3 leading-6`;
export const HINT_CLASS = "mt-1.5 text-sm leading-5 text-ds-amber-800";
export const HELP_CLASS = "mt-1.5 text-sm leading-5 text-ds-n-700";
const CHOICE_TILE =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] border-ds-n-300 bg-white px-4 text-base text-ds-n-900 transition-colors hover:bg-ds-navy-50 has-[:checked]:border-ds-navy-900 has-[:checked]:bg-ds-navy-50 has-[:checked]:font-semibold has-[:focus-visible]:shadow-ds-focus";
const CHOICE_INPUT = "h-5 w-5 shrink-0 accent-[var(--ds-navy-900)] focus:outline-none";
export const GHOST_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none md:text-base";

// Secciones en el orden del PDF original; `keys` sirve para el indicador de avance
const SECTIONS = [
  { id: "apertura", title: "Apertura del acta", keys: ["actaNumero", "actaAnio", "fechaActa", "nombreNna"] },
  {
    id: "nna",
    title: "Datos del niño, niña o adolescente",
    keys: ["fechaNacimiento", "dni", "sexo", "nacionalidad", "domicilio", "localidadNna", "grupoFamiliar"],
  },
  { id: "escolaridad", title: "Escolaridad", keys: ["escolaridad", "nivel", "nivelDetalle", "modalidad", "horario"] },
  { id: "conocimiento", title: "Quién toma conocimiento del hecho", keys: ["conocimientoNombre", "conocimientoRelacion"] },
  { id: "relato", title: "Relato", keys: ["relato", "relatoLugar", "relatoFecha", "relatoHora", "relatoPresentes"] },
  {
    id: "institucion",
    title: "Institución educativa",
    keys: ["escuela", "director", "escuelaDireccion", "escuelaLocalidad", "escuelaTelefono", "escuelaMail"],
  },
  { id: "familia", title: "Actuación con la familia", keys: ["familiaAccion", "familiaDetalle"] },
  { id: "organismos", title: "Intervención a organismos", keys: ["organismos", "organismoOtro", "organismoNombre", "organismoFecha", "organismoHora"] },
  { id: "firma", title: "Quien firma (denunciante)", keys: ["firmaAclaracion", "firmaDni", "firmaDomicilio", "firmaTelefono", "firma"] },
];

export const hasValue = (value) => (Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== "");

// Acta completa (para marcar el paso del protocolo): todos los campos, salvo la firma manuscrita (opcional) y los
// que dependen de otra respuesta cuando no aplican
const OPTIONAL_KEYS = ["firma"];
function isRequired(key, form) {
  if (OPTIONAL_KEYS.includes(key)) return false;
  if (key === "familiaDetalle") return form.familiaAccion === "si";
  if (key === "organismoOtro") return form.organismos.includes("OTRAS");
  return true;
}
const incompleteSections = (form) =>
  SECTIONS.filter((section) => section.keys.some((key) => isRequired(key, form) && !hasValue(form[key])));

// Ayudas de formato: solo avisan, nunca bloquean la generación del PDF
const formatHints = {
  dni: (value) => (/[^\d.\s]/.test(value) ? "El DNI suele llevar solo números." : ""),
  firmaDni: (value) => (/[^\d.\s]/.test(value) ? "El DNI suele llevar solo números." : ""),
  escuelaTelefono: (value) => (/[^\d\s()+-]/.test(value) ? "El teléfono suele llevar solo números." : ""),
  firmaTelefono: (value) => (/[^\d\s()+-]/.test(value) ? "El teléfono suele llevar solo números." : ""),
  escuelaMail: (value) => (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "Revisá el formato del mail (ej.: escuela@mendoza.edu.ar)." : ""),
};

export function Field({ id, label, help, hint, className = "", children }) {
  const helpId = help ? `${id}-ayuda` : undefined;
  const hintId = `${id}-aviso`;
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      {children([helpId, hint ? hintId : null].filter(Boolean).join(" ") || undefined)}
      {help ? (
        <p id={helpId} className={HELP_CLASS}>
          {help}
        </p>
      ) : null}
      <p id={hintId} aria-live="polite" className={hint ? HINT_CLASS : "sr-only"}>
        {hint}
      </p>
    </div>
  );
}

export function ChoiceGroup({ name, legend, options, value, onChange, multiple = false, columns = "sm:grid-cols-3" }) {
  const selected = multiple ? value : value ? [value] : [];
  const toggle = (optionValue) => {
    if (multiple) onChange(value.includes(optionValue) ? value.filter((item) => item !== optionValue) : [...value, optionValue]);
    else onChange(optionValue);
  };

  return (
    <fieldset className="min-w-0">
      <legend className={LABEL_CLASS}>{legend}</legend>
      <div className={`mt-2 grid grid-cols-1 gap-2 ${columns}`}>
        {options.map((option) => (
          <label key={option.value} className={CHOICE_TILE}>
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              className={CHOICE_INPUT}
            />
            {option.formLabel ?? option.label}
          </label>
        ))}
      </div>
      {/* Una opción única no se puede desmarcar: el botón la deja vacía para tildar a mano en el papel */}
      {!multiple && value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="mt-2 rounded-sm text-sm font-semibold text-ds-navy-700 underline underline-offset-2 hover:text-ds-navy-900 focus-visible:shadow-ds-focus focus-visible:outline-none"
        >
          Quitar selección<span className="sr-only"> de {legend}</span>
        </button>
      ) : null}
    </fieldset>
  );
}

// `idPrefix` y `marker` (lo que va en el círculo, por defecto el número de orden) los usa el Informe de Paradero
export function AccordionSection({ section, index, open, filled, onToggle, idPrefix = "acta", marker = index + 1, children }) {
  const buttonId = `${idPrefix}-seccion-${section.id}-boton`;
  const panelId = `${idPrefix}-seccion-${section.id}`;
  return (
    <section className="border-b border-ds-n-200 last:border-b-0">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none md:px-5"
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
              filled ? "bg-ds-navy-900 text-white" : "bg-ds-navy-100 text-ds-navy-900"
            }`}
            aria-hidden="true"
          >
            {marker}
          </span>
          <span className="min-w-0 flex-1 text-base font-bold leading-6 text-ds-navy-900">{section.title}</span>
          <ChevronDown
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={`shrink-0 text-ds-navy-900 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </button>
      </h3>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!open} className="px-4 pb-6 pt-2 md:px-5">
        {children}
      </div>
    </section>
  );
}

// `anexo`: el Anexo I de data/anexos.js (su `href` es el PDF original en blanco)
// `step` (opcional, desde Protocolos): { label: "Paso 7", done, onComplete }. Al generar el PDF con el acta completa
// se llama a `onComplete` para marcar ese paso.
export default function ActaFormModal({ anexo, open, onClose, step = null }) {
  const baseId = useId();
  const titleId = `${baseId}-titulo`;
  const [form, setForm] = useState(ACTA_VACIA);
  // Estado de referencia para saber si hay algo cargado (la escuela precargada no cuenta)
  const [baseline, setBaseline] = useState(ACTA_VACIA);
  const [openSections, setOpenSections] = useState(() => new Set([SECTIONS[0].id]));
  // null | "limpiar" | "cerrar": confirmación en el pie antes de perder lo cargado
  const [confirm, setConfirm] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const confirmCancelRef = useRef(null);

  // Al abrir: formulario vacío, con la escuela recordada en esta pestaña si la hay
  useEffect(() => {
    if (!open) return;
    const { escuela } = leerDatosSesion();
    const initial = { ...ACTA_VACIA, escuela };
    setForm(initial);
    setBaseline(initial);
    setOpenSections(new Set([SECTIONS[0].id]));
    setConfirm(null);
    setStatus("");
  }, [open]);

  const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);
  const filledSections = SECTIONS.filter((section) => section.keys.some((key) => hasValue(form[key])));
  const missingSections = incompleteSections(form);

  // Recargar o cerrar la pestaña con datos cargados: el navegador pide confirmación
  useEffect(() => {
    if (!open || !isDirty) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [open, isDirty]);

  useEffect(() => {
    if (confirm) confirmCancelRef.current?.focus();
  }, [confirm]);

  if (!open) return null;

  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }));
  const fieldId = (key) => `${baseId}-${key}`;

  const textInput = (key, label, { type = "text", inputMode, autoComplete = "off", help, placeholder, className = "" } = {}) => (
    <Field id={fieldId(key)} label={label} help={help} hint={formatHints[key]?.(form[key]) || ""} className={className}>
      {(describedBy) => (
        <input
          id={fieldId(key)}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-describedby={describedBy}
          value={form[key]}
          onChange={(event) => set(key)(event.target.value)}
          className={INPUT_CLASS}
        />
      )}
    </Field>
  );

  const textArea = (key, label, { help, rows = 4, disabled = false, className = "md:col-span-2" } = {}) => (
    <Field id={fieldId(key)} label={label} help={help} className={className}>
      {(describedBy) => (
        <textarea
          id={fieldId(key)}
          rows={rows}
          disabled={disabled}
          aria-describedby={describedBy}
          value={form[key]}
          onChange={(event) => set(key)(event.target.value)}
          className={`${TEXTAREA_CLASS} disabled:cursor-not-allowed disabled:bg-ds-navy-50 disabled:text-ds-n-600`}
        />
      )}
    </Field>
  );

  const toggleSection = (id) =>
    setOpenSections((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const requestClose = () => {
    if (isDirty) setConfirm("cerrar");
    else onClose();
  };

  const clearForm = () => {
    setForm(ACTA_VACIA);
    setBaseline(ACTA_VACIA);
    setConfirm(null);
    setOpenSections(new Set([SECTIONS[0].id]));
    setStatus("Formulario limpio: se borraron todos los datos.");
  };

  // jsPDF se carga recién al generar, para no sumar peso a la vista Anexos
  const buildPdf = async () => {
    const { createActaPdf } = await import("../../lib/actaPdf");
    return createActaPdf(form);
  };

  const downloadPdf = async () => {
    setBusy(true);
    try {
      const doc = await buildPdf();
      doc.save(ACTA_FILENAME);
      guardarDatosSesion({ escuela: form.escuela });
      if (step && !step.done && missingSections.length === 0) {
        step.onComplete();
        setStatus(`PDF generado: ${ACTA_FILENAME}. ${step.label} marcado como completado.`);
      } else {
        setStatus(`PDF generado: ${ACTA_FILENAME}.`);
      }
    } catch {
      setStatus("No se pudo generar el PDF. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const printPdf = async () => {
    // La pestaña se abre dentro del gesto del usuario para que el navegador no la bloquee
    const printWindow = window.open("", "_blank");
    setBusy(true);
    try {
      const doc = await buildPdf();
      guardarDatosSesion({ escuela: form.escuela });
      if (!printWindow) {
        doc.save(ACTA_FILENAME);
        setStatus("El navegador bloqueó la ventana de impresión: se descargó el PDF para imprimirlo.");
        return;
      }
      doc.autoPrint();
      const url = doc.output("bloburl");
      printWindow.location.href = url;
      // El PDF queda solo en memoria del navegador; la URL se libera después de imprimir
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus("Se abrió el PDF para imprimir.");
    } catch {
      printWindow?.close();
      setStatus("No se pudo preparar la impresión. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const blankLink = (className) => (
    <a href={anexo.href} download={anexo.archivo} className={className} aria-label="Descargar formulario en blanco (PDF del Anexo I)">
      <FileDown size={20} strokeWidth={2} aria-hidden="true" />
      <span className="md:hidden">En blanco</span>
      <span className="hidden md:inline">Descargar en blanco</span>
    </a>
  );

  const footer = confirm ? (
    <div role="group" aria-labelledby={`${baseId}-confirmacion`} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p id={`${baseId}-confirmacion`} className="text-base font-semibold leading-6 text-ds-navy-900">
        {confirm === "limpiar" ? "¿Borrar todos los datos cargados?" : "Si cerrás, se pierden los datos cargados (no se guardan en ningún lado)."}
      </p>
      <div className="grid grid-cols-2 gap-3 md:flex md:shrink-0">
        <button ref={confirmCancelRef} type="button" onClick={() => setConfirm(null)} className={SECONDARY_BUTTON}>
          {confirm === "limpiar" ? "Cancelar" : "Seguir completando"}
        </button>
        <button
          type="button"
          onClick={confirm === "limpiar" ? clearForm : onClose}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ds-red-700 px-5 text-sm font-bold text-white transition-colors hover:bg-ds-red-800 focus-visible:shadow-ds-focus focus-visible:outline-none md:text-base"
        >
          {confirm === "limpiar" ? "Borrar datos" : "Cerrar y descartar"}
        </button>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => setConfirm("limpiar")} className={`${GHOST_BUTTON} hidden md:inline-flex`}>
        <Trash2 size={20} strokeWidth={2} aria-hidden="true" />
        Limpiar formulario
      </button>
      <div className="grid flex-1 grid-cols-2 gap-3 md:flex md:flex-none md:justify-end md:ml-auto">
        {blankLink(SECONDARY_BUTTON)}
        <button type="button" onClick={printPdf} disabled={busy} className={`${SECONDARY_BUTTON} hidden disabled:opacity-50 md:inline-flex`}>
          <Printer size={20} strokeWidth={2} aria-hidden="true" />
          Imprimir
        </button>
        <button type="button" onClick={downloadPdf} disabled={busy} className={`${PRIMARY_BUTTON} disabled:opacity-50`}>
          <Download size={20} strokeWidth={2} aria-hidden="true" />
          Generar PDF
        </button>
      </div>
    </div>
  );

  return (
    <Sheet
      open
      onClose={confirm ? () => setConfirm(null) : requestClose}
      titleId={titleId}
      eyebrow="Anexo I"
      title="Formulario de Acta – Ley N.° 9054"
      accentColor="var(--ds-stripe-1)"
      widthClassName="md:max-w-[880px]"
      panelClassName="h-[94dvh] md:h-auto md:max-h-[calc(100vh-48px)] md:rounded-xl"
      footer={footer}
    >
      <form
        className="px-5 pb-6 md:px-7"
        noValidate
        onSubmit={(event) => {
          // Enter en un campo no genera nada por sorpresa
          event.preventDefault();
        }}
      >
        <aside aria-labelledby={`${baseId}-uso`} className="rounded-lg border border-ds-n-200 border-l-4 border-l-ds-amber-400 bg-white p-4">
          <h3 id={`${baseId}-uso`} className="text-base font-bold leading-6 text-ds-navy-900">
            {ACTA_USO.title}
          </h3>
          <p className="mt-1 text-sm leading-[22px] text-ds-n-900 md:text-base md:leading-6">{ACTA_USO.intro}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-[22px] text-ds-n-900 md:text-base md:leading-6">
            {ACTA_USO.items.map((item) => (
              <li key={item.apartado}>
                <span className="font-semibold">{item.apartado}:</span> {item.texto}
              </li>
            ))}
          </ul>
        </aside>

        <div className="mt-4 overflow-hidden rounded-lg border border-ds-n-200 bg-white">
          {SECTIONS.map((section, index) => (
            <AccordionSection
              key={section.id}
              section={section}
              index={index}
              open={openSections.has(section.id)}
              filled={filledSections.includes(section)}
              onToggle={() => toggleSection(section.id)}
            >
              <div className="grid gap-5 md:grid-cols-2">{renderSection(section.id)}</div>
            </AccordionSection>
          ))}
        </div>

        {/* Desde Protocolos: aviso cuando el acta está completa (al generar el PDF se marca el paso) o el paso ya se marcó */}
        {step ? (
          step.done ? (
            <p className="mt-5 flex gap-3 rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-4 text-sm font-semibold leading-[22px] text-ds-green-800 md:text-base md:leading-6">
              <CircleCheck size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              {step.label} completado.
            </p>
          ) : missingSections.length ? null : (
            <p className="mt-5 flex gap-3 rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-4 text-sm font-semibold leading-[22px] text-ds-green-800 md:text-base md:leading-6">
              <CircleCheck size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              Acta completa: al generar el PDF, el {step.label.toLowerCase()} se marca como completado.
            </p>
          )
        ) : null}

        {/* Mobile: el pie solo tiene "En blanco" y "Generar PDF"; imprimir y limpiar quedan al final */}
        <div className="mt-5 grid grid-cols-2 gap-3 md:hidden">
          <button type="button" onClick={printPdf} disabled={busy} className={`${SECONDARY_BUTTON} disabled:opacity-50`}>
            <Printer size={20} strokeWidth={2} aria-hidden="true" />
            Imprimir
          </button>
          <button type="button" onClick={() => setConfirm("limpiar")} className={SECONDARY_BUTTON}>
            <Trash2 size={20} strokeWidth={2} aria-hidden="true" />
            Limpiar
          </button>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {status}
        </p>
      </form>
    </Sheet>
  );

  function renderSection(id) {
    switch (id) {
      case "apertura":
        return (
          <>
            <div className="grid max-w-[360px] grid-cols-2 gap-4 md:col-span-2">
              {textInput("actaNumero", "Acta N°")}
              {textInput("actaAnio", "Año", { inputMode: "numeric" })}
            </div>
            {textInput("fechaActa", "Fecha del acta", {
              type: "date",
            })}
            {textInput("nombreNna", "Nombre y apellido del niño/a o adolescente")}
          </>
        );
      case "nna":
        return (
          <>
            {textInput("fechaNacimiento", "Fecha de nacimiento", { type: "date" })}
            {textInput("dni", "D.N.I. N°", { inputMode: "numeric" })}
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("sexo")} legend="Sexo" options={SEXO} value={form.sexo} onChange={set("sexo")} columns="grid-cols-3" />
            </div>
            {textInput("nacionalidad", "Nacionalidad")}
            {textInput("localidadNna", "Localidad")}
            {textInput("domicilio", "Domicilio del niño/niña/adolescente", { className: "md:col-span-2" })}
            {textArea("grupoFamiliar", "Grupo familiar conviviente", { rows: 3 })}
          </>
        );
      case "escolaridad":
        return (
          <>
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("escolaridad")} legend="Escolaridad" options={ESCOLARIDAD} value={form.escolaridad} onChange={set("escolaridad")} />
            </div>
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("nivel")} legend="Nivel" options={NIVEL} value={form.nivel} onChange={set("nivel")} />
            </div>
            {textInput("nivelDetalle", "Salita, grado o año (cuál)", { placeholder: "Ej.: 5° B" })}
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("modalidad")}
                legend="Modalidad"
                options={MODALIDAD}
                value={form.modalidad}
                onChange={set("modalidad")}
                columns="sm:grid-cols-2"
              />
            </div>
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("horario")} legend="Horario" options={HORARIO} value={form.horario} onChange={set("horario")} />
            </div>
          </>
        );
      case "conocimiento":
        return (
          <>
            {textInput("conocimientoNombre", "Nombre y apellido")}
            {textInput("conocimientoRelacion", "Relación con el NNA", {
              help: "Docente, profesional de equipo técnico, cuidador/a, pariente, vecino/a, etc.",
            })}
          </>
        );
      case "relato":
        return (
          <>
            {textArea("relato", "Relato espontáneo del NNA", {
              rows: 8,
              help: "Transcribí textualmente lo que expresó, sin interpretar ni resumir.",
            })}
            {textInput("relatoLugar", "Lugar donde fue expresado", { className: "md:col-span-2" })}
            {textInput("relatoFecha", "Fecha en que fue expresado", { type: "date" })}
            {textInput("relatoHora", "Hora en que fue expresado", { type: "time" })}
            {textArea("relatoPresentes", "Personas presentes", { rows: 3 })}
          </>
        );
      case "institucion":
        return (
          <>
            {textInput("escuela", "Escuela (número y nombre)", { autoComplete: "organization", className: "md:col-span-2" })}
            {textInput("director", "Director/a a cargo (nombre y apellido)")}
            {textInput("escuelaDireccion", "Dirección de la escuela")}
            {textInput("escuelaLocalidad", "Localidad")}
            {textInput("escuelaTelefono", "Teléfono", { type: "tel", inputMode: "tel" })}
            {textInput("escuelaMail", "Mail de la escuela", { type: "email", inputMode: "email", className: "md:col-span-2" })}
          </>
        );
      case "familia":
        return (
          <>
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("familiaAccion")}
                legend="¿Se realizó alguna acción con la familia en relación con las situaciones observadas?"
                options={SI_NO}
                value={form.familiaAccion}
                onChange={set("familiaAccion")}
                columns="grid-cols-2"
              />
            </div>
            {textArea("familiaDetalle", "En caso afirmativo: lugar y fecha, quiénes participaron y acciones realizadas", {
              disabled: form.familiaAccion !== "si",
            })}
          </>
        );
      case "organismos":
        return (
          <>
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("organismos")}
                legend="Se le dio intervención a"
                options={ORGANISMOS}
                value={form.organismos}
                onChange={set("organismos")}
                multiple
                columns="grid-cols-2 sm:grid-cols-4"
              />
            </div>
            {form.organismos.includes("OTRAS") ? textInput("organismoOtro", "Especificar otro organismo", { className: "md:col-span-2" }) : null}
            {textInput("organismoNombre", "Nombre de quien intervino en el organismo", { className: "md:col-span-2" })}
            {textInput("organismoFecha", "Fecha", { type: "date" })}
            {textInput("organismoHora", "Hora", { type: "time" })}
          </>
        );
      case "firma":
        return (
          <>
            {textInput("firmaAclaracion", "Aclaración (nombre y apellido)")}
            {textInput("firmaDni", "DNI", { inputMode: "numeric" })}
            {textInput("firmaDomicilio", "Domicilio laboral")}
            {textInput("firmaTelefono", "Teléfono", { type: "tel", inputMode: "tel" })}
            <div className="md:col-span-2">
              <SignaturePad label="Firma del denunciante (opcional)" value={form.firma} onChange={set("firma")} />
            </div>
          </>
        );
      default:
        return null;
    }
  }
}
