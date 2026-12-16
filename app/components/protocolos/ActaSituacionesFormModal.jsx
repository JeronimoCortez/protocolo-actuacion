"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Download, FileDown, Plus, Printer, Trash2, X } from "lucide-react";
import Sheet from "./Sheet";
import SignaturePad from "./SignaturePad";
import { CodeBadge } from "./TitleSelector";
import { EjeIcon } from "../brandIcons";
import { getEjeTheme } from "./ejeTheme";
import { INPUT_CLASS } from "../ProtocolStepsPdfActions";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "../anexos/AnexoCard";
import { AccordionSection, ChoiceGroup, Field, GHOST_BUTTON, TEXTAREA_CLASS, hasValue } from "../anexos/ActaFormModal";
import { guardarDatosSesion, leerDatosSesion } from "../../lib/datosSesion";
import {
  ACTA_MODELO,
  ACTA_SITUACIONES_FILENAME,
  CUMPLIO,
  GESTIONES,
  MODALIDADES,
  NIVELES,
  TURNOS,
  actaSituacionesVacia,
  pasoVacio,
  personaVacia,
} from "../../data/actaSituaciones";

// Formulario online del Acta para registro de situaciones emergentes, con el mismo patrón que el Anexo I y el Informe
// de Paradero. Se abre desde cualquier procedimiento de Protocolos (salvo los apartados que usan el Anexo I).
// Privacidad: los datos del acta viven solo en el estado de este componente; nunca se guardan ni se envían a ningún
// servidor. El PDF se arma en el navegador. Lo único que se recuerda es la escuela (lib/datosSesion.js, en
// sessionStorage hasta que se cierre la pestaña): se precarga al abrir y se actualiza al generar o imprimir el PDF.
// No marca pasos del protocolo: los pasos de la Hoja de ruta se siguen marcando a mano o desde sus propios formularios.

// Secciones en el orden del PDF; `keys` sirve para el indicador de avance
const SECTIONS = [
  { id: "encabezado", title: "Encabezado del acta", keys: ["actaNumero", "actaAnio", "folioNumero", "fechaActa", "horaActa"] },
  {
    id: "institucion",
    title: "Datos de la institución educativa",
    keys: ["escuelaNumero", "escuelaNombre", "niveles", "modalidad", "modalidadOtra", "turno", "gestion", "regional", "seccionSupervision", "departamento"],
  },
  { id: "hecho", title: "Datos del hecho", keys: ["fechaHecho", "horaHecho", "lugarHecho", "relato", "orientaciones"] },
  { id: "personas", title: "Personas que constan en el acta", keys: ["personas"] },
  { id: "pasos", title: "Pasos del protocolo", keys: ["pasos"] },
  { id: "firmas", title: "Firmas y aclaraciones", keys: ["intervinientes", "directivo"] },
];

// Valor cargado en un campo, una fila o un firmante (las listas cuentan si alguna fila tiene algo)
const filled = (value) => {
  if (Array.isArray(value)) return value.some(filled);
  if (value && typeof value === "object") return Object.values(value).some(filled);
  return hasValue(value);
};
// En "Pasos" los textos del protocolo no cuentan como avance: solo lo que se marca
const sectionHasData = (section, form) =>
  section.id === "pasos"
    ? form.pasos.some((paso) => hasValue(paso.cumplio))
    : section.keys.some((key) => filled(form[key]));

// Ayudas de formato: solo avisan, nunca bloquean la generación del PDF
const dniHint = (value) => (/[^\d.\s]/.test(value) ? "El DNI suele llevar solo números." : "");
const anioHint = (value) => (value && !/^\d{4}$/.test(value.trim()) ? "Escribí el año con cuatro cifras (ej.: 2026)." : "");

const NOTE_CLASS = "text-sm leading-5 text-ds-n-700 md:col-span-2";
const ROW_FIELDSET = "min-w-0 rounded-md border border-ds-n-200 p-4 md:col-span-2";
const ROW_LEGEND = "px-1 text-base font-bold leading-6 text-ds-navy-900";
const REMOVE_BUTTON =
  "inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-ds-red-700 transition-colors hover:bg-ds-red-50 focus-visible:shadow-ds-focus focus-visible:outline-none";

// Estado inicial: vacío, con el eje, la situación y los pasos del procedimiento abierto y la escuela recordada.
// Eje, situación y pasos son fijos (van al PDF tal cual): de cada paso solo se marca si se cumplió. Los pasos ya
// marcados como completados en la Hoja de ruta llegan con "Sí" (se puede cambiar).
function initialForm(precarga, escuela = "") {
  const pasos = (precarga?.pasos ?? [])
    .filter((paso) => paso?.texto)
    .map((paso) => ({ ...pasoVacio(paso.texto, paso.numero), cumplio: paso.completado ? "si" : "" }));
  return {
    ...actaSituacionesVacia(),
    eje: precarga?.eje ?? "",
    situacion: precarga?.situacion ?? "",
    escuelaNombre: escuela,
    // Sin pasos en pantalla (p. ej., 10.2.1 sin tipo de arma elegido) la tabla del PDF sale en blanco
    pasos,
  };
}

// `precarga`: el procedimiento desde el que se tocó "Confeccionar acta": { ejeNumero, eje: "2 – Consumos problemáticos",
// situacion: "2.2 – Aparente estado de intoxicación", etiqueta: "2.2", nombre: "Aparente estado de intoxicación",
// pasos: [{ numero, texto, completado }] } (los de la vista, con las condiciones elegidas y su estado en la Hoja de ruta). El formulario se monta al abrir y se
// desmonta al cerrar, así no queda ningún dato en memoria.
export default function ActaSituacionesFormModal({ precarga, onClose }) {
  const baseId = useId();
  const titleId = `${baseId}-titulo`;
  const theme = getEjeTheme(precarga?.ejeNumero);
  const [form, setForm] = useState(() => initialForm(precarga, leerDatosSesion().escuela));
  // Estado de referencia para saber si hay algo cargado (la precarga y la escuela recordada no cuentan)
  const [baseline, setBaseline] = useState(form);
  const [openSections, setOpenSections] = useState(() => new Set([SECTIONS[0].id]));
  // null | "limpiar" | "cerrar": confirmación en el pie antes de perder lo cargado
  const [confirm, setConfirm] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const confirmCancelRef = useRef(null);
  const addPersonaRef = useRef(null);

  const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);
  const filledSections = SECTIONS.filter((section) => sectionHasData(section, form));

  // Recargar o cerrar la pestaña con datos cargados: el navegador pide confirmación
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (confirm) confirmCancelRef.current?.focus();
  }, [confirm]);

  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }));
  // Campo de una fila de tabla (personas, pasos) o de un firmante
  const setRow = (listKey, index, key) => (value) =>
    setForm((previous) => ({
      ...previous,
      [listKey]: previous[listKey].map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)),
    }));
  const setDirectivo = (key) => (value) => setForm((previous) => ({ ...previous, directivo: { ...previous.directivo, [key]: value } }));
  const fieldId = (key) => `${baseId}-${key}`;

  const addPersona = () => {
    setForm((previous) => ({ ...previous, personas: [...previous.personas, personaVacia()] }));
    setStatus(`Se agregó la persona ${form.personas.length + 1}.`);
    // El foco pasa al primer campo de la fila nueva
    const nextIndex = form.personas.length;
    requestAnimationFrame(() => document.getElementById(fieldId(`personas-${nextIndex}-nombre`))?.focus());
  };

  // Siempre queda al menos una fila; el foco vuelve al botón "Agregar" de la tabla
  const removePersona = (index) => {
    setForm((previous) => {
      const rows = previous.personas.filter((_, rowIndex) => rowIndex !== index);
      return { ...previous, personas: rows.length ? rows : [personaVacia()] };
    });
    setStatus(`Se quitó la persona ${index + 1}.`);
    requestAnimationFrame(() => addPersonaRef.current?.focus());
  };

  const textInput = (key, label, { type = "text", inputMode, autoComplete = "off", help, hint = "", className = "", value, onChange } = {}) => (
    <Field id={fieldId(key)} label={label} help={help} hint={hint} className={className}>
      {(describedBy) => (
        <input
          id={fieldId(key)}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          value={value ?? form[key]}
          onChange={(event) => (onChange ?? set(key))(event.target.value)}
          className={INPUT_CLASS}
        />
      )}
    </Field>
  );

  const textArea = (key, label, { help, rows = 4, className = "md:col-span-2", value, onChange } = {}) => (
    <Field id={fieldId(key)} label={label} help={help} className={className}>
      {(describedBy) => (
        <textarea
          id={fieldId(key)}
          rows={rows}
          aria-describedby={describedBy}
          value={value ?? form[key]}
          onChange={(event) => (onChange ?? set(key))(event.target.value)}
          className={TEXTAREA_CLASS}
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

  // Borra lo cargado; vuelve a precargar eje, situación y pasos del procedimiento (no la escuela)
  const clearForm = () => {
    const empty = initialForm(precarga);
    setForm(empty);
    setBaseline(empty);
    setConfirm(null);
    setOpenSections(new Set([SECTIONS[0].id]));
    setStatus("Formulario limpio: se borraron todos los datos.");
  };

  // jsPDF se carga recién al generar, para no sumar peso a la vista Protocolos
  const buildPdf = async () => {
    const { createActaSituacionesPdf } = await import("../../lib/actaSituacionesPdf");
    return createActaSituacionesPdf(form);
  };

  const downloadPdf = async () => {
    setBusy(true);
    try {
      const doc = await buildPdf();
      doc.save(ACTA_SITUACIONES_FILENAME);
      guardarDatosSesion({ escuela: form.escuelaNombre });
      setStatus(`PDF generado: ${ACTA_SITUACIONES_FILENAME}.`);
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
      guardarDatosSesion({ escuela: form.escuelaNombre });
      if (!printWindow) {
        doc.save(ACTA_SITUACIONES_FILENAME);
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
    <a href={ACTA_MODELO.href} download={ACTA_MODELO.archivo} className={className} aria-label="Descargar acta en blanco (PDF del modelo)">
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
      eyebrow={precarga?.ejeNumero ? `Eje ${precarga.ejeNumero} · Acta` : "Acta"}
      title="Acta para registro de situaciones emergentes"
      accentColor={theme.color}
      icon={precarga?.ejeNumero ? <EjeIcon numero={precarga.ejeNumero} className="h-12 w-12 md:h-14 md:w-14" /> : null}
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
        <div className="overflow-hidden rounded-lg border border-ds-n-200 bg-white">
          {SECTIONS.map((section, index) => (
            <AccordionSection
              key={section.id}
              section={section}
              index={index}
              idPrefix="acta-situaciones"
              open={openSections.has(section.id)}
              filled={filledSections.includes(section)}
              onToggle={() => toggleSection(section.id)}
            >
              <div className="grid gap-5 md:grid-cols-2">{renderSection(section.id)}</div>
            </AccordionSection>
          ))}
        </div>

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
      case "encabezado":
        return (
          <>
            {/* Procedimiento del acta: fijo, el de la pantalla desde la que se abrió */}
            <dl className="space-y-3 rounded-lg border border-ds-n-200 bg-ds-navy-50 p-4 md:col-span-2">
              <div>
                <dt className="text-sm font-bold leading-5 text-ds-navy-900">Eje</dt>
                <dd className="mt-1 text-base leading-6 text-ds-n-900">Eje {form.eje}</dd>
              </div>
              <div>
                <dt className="text-sm font-bold leading-5 text-ds-navy-900">Situación (apartado del Protocolo)</dt>
                <dd className="mt-1.5 flex items-start gap-3 text-base font-medium leading-6 text-ds-navy-900">
                  {precarga?.etiqueta ? <CodeBadge code={precarga.etiqueta} selected /> : null}
                  <span className="min-w-0 pt-1">{precarga?.nombre || form.situacion}</span>
                </dd>
              </div>
            </dl>
            <div className="grid grid-cols-3 gap-4 md:col-span-2 md:max-w-[540px]">
              {textInput("actaNumero", "Acta N°")}
              {textInput("actaAnio", "Año", { inputMode: "numeric", hint: anioHint(form.actaAnio) })}
              {textInput("folioNumero", "Folio N°")}
            </div>
            {textInput("fechaActa", "Fecha del acta", { type: "date" })}
            {textInput("horaActa", "Hora del acta", { type: "time" })}
          </>
        );
      case "institucion":
        return (
          <>
            {textInput("escuelaNumero", "Escuela N°")}
            {textInput("escuelaNombre", "Nombre de la escuela", { autoComplete: "organization" })}
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("niveles")} legend="Nivel (podés marcar más de uno)" options={NIVELES} value={form.niveles} onChange={set("niveles")} multiple />
            </div>
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("modalidad")}
                legend="Modalidad"
                options={MODALIDADES}
                value={form.modalidad}
                onChange={set("modalidad")}
                columns="grid-cols-2 sm:grid-cols-4"
              />
            </div>
            {form.modalidad === "otra" ? textInput("modalidadOtra", "Otra modalidad (cuál)", { className: "md:col-span-2" }) : null}
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("turno")} legend="Turno" options={TURNOS} value={form.turno} onChange={set("turno")} columns="grid-cols-2 sm:grid-cols-4" />
            </div>
            <div className="md:col-span-2">
              <ChoiceGroup name={fieldId("gestion")} legend="Gestión" options={GESTIONES} value={form.gestion} onChange={set("gestion")} columns="grid-cols-2" />
            </div>
            {textInput("regional", "Regional")}
            {textInput("seccionSupervision", "Secc. de Supervisión")}
            {textInput("departamento", "Departamento")}
          </>
        );
      case "hecho":
        return (
          <>
            {textInput("fechaHecho", "Fecha del hecho", { type: "date" })}
            {textInput("horaHecho", "Hora del hecho", { type: "time" })}
            {textInput("lugarHecho", "Lugar del hecho", { help: "Aula, patio, baño, etc.", className: "md:col-span-2" })}
            {textArea("relato", "Relato de lo ocurrido", { rows: 8, help: "Describir la situación." })}
            {textArea("orientaciones", "Orientaciones generales brindadas", { rows: 4 })}
          </>
        );
      case "personas":
        return (
          <>
            {form.personas.map((persona, index) => {
              const key = (campo) => `personas-${index}-${campo}`;
              return (
                <fieldset key={index} className={ROW_FIELDSET}>
                  <legend className={ROW_LEGEND}>Persona {index + 1}</legend>
                  <div className="grid gap-4 md:grid-cols-2">
                    {textInput(key("nombre"), "Nombre y apellido completo", { value: persona.nombre, onChange: setRow("personas", index, "nombre") })}
                    {textInput(key("dni"), "DNI", { inputMode: "numeric", hint: dniHint(persona.dni), value: persona.dni, onChange: setRow("personas", index, "dni") })}
                    {textInput(key("cargo"), "Cargo / función / curso y división", { value: persona.cargo, onChange: setRow("personas", index, "cargo") })}
                    {textInput(key("rol"), "Rol", { value: persona.rol, onChange: setRow("personas", index, "rol") })}
                  </div>
                  {form.personas.length > 1 || filled(persona) ? (
                    <button type="button" onClick={() => removePersona(index)} className={`${REMOVE_BUTTON} mt-3`}>
                      <X size={18} strokeWidth={2} aria-hidden="true" />
                      Quitar persona {index + 1}
                    </button>
                  ) : null}
                </fieldset>
              );
            })}
            <div className="md:col-span-2">
              <button ref={addPersonaRef} type="button" onClick={addPersona} className={SECONDARY_BUTTON}>
                <Plus size={20} strokeWidth={2} aria-hidden="true" />
                Agregar persona
              </button>
            </div>
          </>
        );
      case "pasos":
        return (
          <>
            <p className={NOTE_CLASS}>
              Los pasos establecidos en el Protocolo para la situación, como se ven en pantalla. Indicá si se cumplió cada uno.
            </p>
            {form.pasos.length ? null : (
              <p className={NOTE_CLASS}>
                Este procedimiento no tiene pasos en pantalla (si tiene opciones, elegí una antes de confeccionar el acta). En el PDF, la tabla sale en
                blanco para completar a mano.
              </p>
            )}
            {form.pasos.map((paso, index) => {
              const nombre = paso.numero ? `Paso ${paso.numero}` : `Paso ${index + 1}`;
              return (
                <fieldset key={index} className={ROW_FIELDSET}>
                  <legend className={ROW_LEGEND}>{nombre}</legend>
                  <p className="text-base leading-6 text-ds-n-900">{paso.paso}</p>
                  <div className="mt-4">
                    <ChoiceGroup
                      name={fieldId(`pasos-${index}-cumplio`)}
                      legend={`¿Se cumplió el ${nombre.toLowerCase()}?`}
                      options={CUMPLIO}
                      value={paso.cumplio}
                      onChange={setRow("pasos", index, "cumplio")}
                      columns="grid-cols-2 sm:max-w-[360px]"
                    />
                  </div>
                </fieldset>
              );
            })}
          </>
        );
      case "firmas":
        return (
          <>
            {form.intervinientes.map((persona, index) => {
              const key = (campo) => `intervinientes-${index}-${campo}`;
              return (
                <fieldset key={index} className={ROW_FIELDSET}>
                  <legend className={ROW_LEGEND}>Firma interviniente {index + 1}</legend>
                  <div className="grid gap-4 md:grid-cols-2">
                    {textInput(key("aclaracion"), "Aclaración", { value: persona.aclaracion, onChange: setRow("intervinientes", index, "aclaracion") })}
                    {textInput(key("dni"), "DNI", {
                      inputMode: "numeric",
                      hint: dniHint(persona.dni),
                      value: persona.dni,
                      onChange: setRow("intervinientes", index, "dni"),
                    })}
                    <div className="md:col-span-2">
                      <SignaturePad
                        label={`Firma interviniente ${index + 1} (opcional)`}
                        value={persona.firma}
                        onChange={setRow("intervinientes", index, "firma")}
                      />
                    </div>
                  </div>
                </fieldset>
              );
            })}
            <fieldset className={ROW_FIELDSET}>
              <legend className={ROW_LEGEND}>Firma del equipo directivo o autoridad a cargo</legend>
              <div className="grid gap-4 md:grid-cols-2">
                {textInput("directivo-aclaracion", "Aclaración", { value: form.directivo.aclaracion, onChange: setDirectivo("aclaracion") })}
                {textInput("directivo-cargo", "Cargo", { value: form.directivo.cargo, onChange: setDirectivo("cargo") })}
                <div className="md:col-span-2">
                  <SignaturePad label="Firma del equipo directivo (opcional)" value={form.directivo.firma} onChange={setDirectivo("firma")} />
                </div>
              </div>
            </fieldset>
            <p className={NOTE_CLASS}>El sello de la institución se coloca a mano sobre el acta impresa.</p>
          </>
        );
      default:
        return null;
    }
  }
}
