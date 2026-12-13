"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CircleCheck, Download, FileDown, Hash, ImagePlus, Mail, PenLine, Printer, Trash2 } from "lucide-react";
import Sheet from "./Sheet";
import SignaturePad from "./SignaturePad";
import { INPUT_CLASS } from "../ProtocolStepsPdfActions";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "../anexos/AnexoCard";
import {
  AccordionSection,
  ChoiceGroup,
  Field,
  GHOST_BUTTON,
  HELP_CLASS,
  TEXTAREA_CLASS,
  hasValue,
} from "../anexos/ActaFormModal";
import { guardarDatosSesion, leerDatosSesion } from "../../lib/datosSesion";
import {
  COMO_SE_VIO,
  LUGARES_FRECUENTES,
  PARADERO_AVISO_COMUN,
  PARADERO_EMAIL,
  PARADERO_VACIO,
  REDES_SOCIALES,
  RIESGOS,
  accionesVacias,
  paraderoBlankHref,
} from "../../data/paradero";

// Formulario online del Informe por Averiguación de Paradero (protocolos 5.1, 6.1 y 6.2), con el mismo patrón que el
// Anexo I. Privacidad: los datos (de menores, de salud mental) y la fotografía viven solo en el estado de este
// componente; el contenido del informe nunca se guarda ni se envía a ningún servidor. El PDF se arma en el navegador.
// Lo único que se recuerda es la escuela (lib/datosSesion.js, en sessionStorage hasta que se cierre la pestaña): se
// precarga al abrir y se actualiza al generar o imprimir el PDF.

// La foto se reduce antes de incrustarla: lado mayor y calidad JPEG
const PHOTO_MAX_SIDE = 800;
const PHOTO_QUALITY = 0.82;

// Secciones en el orden del PDF; `marker` es el número de sección del PDF y `keys` sirve para el indicador de avance
const SECTIONS = [
  { id: "encabezado", title: "Datos del informe", marker: <Hash size={14} strokeWidth={2.5} />, keys: ["informeNumero", "fechaConfeccion", "horaConfeccion", "incidente911"] },
  { id: "institucion", title: "Datos de la institución educativa", marker: 1, keys: ["escuela", "directivo", "escuelaDireccion", "escuelaTelefono", "escuelaMail"] },
  { id: "acciones", title: "Acciones realizadas desde la escuela", marker: 2, keys: ["acciones"] },
  { id: "nna", title: "Identificación del NNA", marker: 3, keys: ["nnaNombre", "nnaDni", "nnaFechaNacimiento", "nnaEdad", "nnaNacionalidad", "foto"] },
  { id: "fisica", title: "Descripción física", marker: 4, keys: ["altura", "peso", "contextura", "colorPiel", "colorOjos", "cabello", "senas"] },
  { id: "vestimenta", title: "Vestimenta al momento de ausentarse", marker: 5, keys: ["vestSuperior", "vestInferior", "calzado", "vestOtros"] },
  {
    id: "circunstancias",
    title: "Circunstancias de la ausencia",
    marker: 6,
    keys: ["ausenciaFecha", "ausenciaHora", "ultimaPersona", "lugar", "comoSeVio", ...COMO_SE_VIO.flatMap((option) => (option.detailKey ? [option.detailKey] : []))],
  },
  {
    id: "busqueda",
    title: "Información relevante para la búsqueda",
    marker: 7,
    keys: ["lugares", ...LUGARES_FRECUENTES.map((option) => option.detailKey), ...REDES_SOCIALES.map((red) => red.key)],
  },
  {
    id: "riesgo",
    title: "Factores de vulnerabilidad y riesgo",
    marker: 8,
    keys: ["ausentismoProlongado", "cantidadFaltas", "saludMental", "medicacion", "autolesiones", "consumo", "sustancias", "riesgos", "riesgoOtro", "observaciones"],
  },
  { id: "contexto", title: "Información de contexto", marker: 9, keys: ["situacionEmocional", "manifestaciones", "conflictos", "personasPosibles"] },
  { id: "firma", title: "Firma del directivo", marker: <PenLine size={14} strokeWidth={2.5} />, keys: ["firmaAclaracion", "firma"] },
];

const accionesConDatos = (acciones) => Object.values(acciones ?? {}).some((fila) => Object.values(fila).some(hasValue));
const sectionHasData = (section, form) => section.keys.some((key) => (key === "acciones" ? accionesConDatos(form.acciones) : hasValue(form[key])));

// Informe completo (para marcar el paso del protocolo). Son opcionales: la foto, la firma manuscrita, las
// observaciones, las casillas de riesgos, "Sustancias" (depende del consumo) y cada red social por separado.
// Los detalles se piden solo si su casilla está tildada.
const OPTIONAL_KEYS = ["foto", "firma", "observaciones", "riesgos", "sustancias", ...REDES_SOCIALES.map((red) => red.key)];
function isRequired(key, form) {
  if (OPTIONAL_KEYS.includes(key)) return false;
  const como = COMO_SE_VIO.find((option) => option.detailKey === key);
  if (como) return form.comoSeVio.includes(como.value);
  const lugar = LUGARES_FRECUENTES.find((option) => option.detailKey === key);
  if (lugar) return form.lugares.includes(lugar.value);
  if (key === "riesgoOtro") return form.riesgos.includes("otro");
  // Lugares frecuentes o redes sociales: alcanza con un dato de la sección 7
  if (key === "lugares") return !REDES_SOCIALES.some((red) => hasValue(form[red.key]));
  return true;
}
function isSectionComplete(section, form) {
  return section.keys.every((key) => {
    // Cada acción: registro de lo actuado y responsable (la observación es opcional)
    if (key === "acciones") return Object.values(form.acciones).every((fila) => hasValue(fila.registro) && hasValue(fila.responsable));
    return !isRequired(key, form) || hasValue(form[key]);
  });
}
const incompleteSections = (form) => SECTIONS.filter((section) => !isSectionComplete(section, form));

// Ayudas de formato: solo avisan, nunca bloquean la generación del PDF
const onlyDigits = (label) => (value) => (/[^\d.\s]/.test(value) ? `${label} suele llevar solo números.` : "");
const formatHints = {
  nnaDni: onlyDigits("El DNI"),
  nnaEdad: onlyDigits("La edad"),
  cantidadFaltas: onlyDigits("La cantidad de faltas"),
  escuelaTelefono: (value) => (/[^\d\s()+-]/.test(value) ? "El teléfono suele llevar solo números." : ""),
  escuelaMail: (value) => (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "Revisá el formato del mail (ej.: escuela@mendoza.edu.ar)." : ""),
};

// Lee la imagen elegida, la achica y la devuelve como JPEG en dataURL. El archivo original no se guarda.
async function reducePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    // Fondo blanco: una imagen con transparencia saldría negra en JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", PHOTO_QUALITY);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const ejeIconSrc = (eje) => `/icons/ejes/eje-${String(eje).padStart(2, "0")}.png`;

// `variante`: la de data/paradero.js que corresponde al paso (color, textos, filas extra y PDF en blanco)
// `step` (opcional, desde Protocolos): { label: "Paso 6", done, onComplete }. Al generar el PDF con el informe
// completo se llama a `onComplete` para marcar ese paso.
export default function ParaderoFormModal({ variante, open, onClose, step = null }) {
  const baseId = useId();
  const titleId = `${baseId}-titulo`;
  const emptyForm = useMemo(() => ({ ...PARADERO_VACIO, acciones: accionesVacias(variante) }), [variante]);
  const [form, setForm] = useState(emptyForm);
  // Estado de referencia para saber si hay algo cargado (la escuela precargada no cuenta)
  const [baseline, setBaseline] = useState(emptyForm);
  const [openSections, setOpenSections] = useState(() => new Set([SECTIONS[0].id]));
  // null | "limpiar" | "cerrar": confirmación en el pie antes de perder lo cargado
  const [confirm, setConfirm] = useState(null);
  const [status, setStatus] = useState("");
  const [photoHint, setPhotoHint] = useState("");
  const [busy, setBusy] = useState(false);
  // Después de generar el PDF: recordatorio de envío por mail
  const [generated, setGenerated] = useState(false);
  const confirmCancelRef = useRef(null);
  const photoInputRef = useRef(null);
  // Ícono del eje para el membrete del PDF (imagen pública, no son datos del informe)
  const iconRef = useRef(null);

  // Al abrir: formulario vacío, con la escuela recordada en esta pestaña si la hay
  useEffect(() => {
    if (!open) return;
    const { escuela } = leerDatosSesion();
    const initial = { ...emptyForm, escuela };
    setForm(initial);
    setBaseline(initial);
    setOpenSections(new Set([SECTIONS[0].id]));
    setConfirm(null);
    setStatus("");
    setPhotoHint("");
    setGenerated(false);
  }, [open, emptyForm]);

  useEffect(() => {
    if (!open || !variante) return undefined;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      const side = Math.min(240, img.naturalWidth);
      canvas.width = side;
      canvas.height = Math.round((img.naturalHeight * side) / img.naturalWidth);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      iconRef.current = { data: canvas.toDataURL("image/png") };
    };
    img.src = ejeIconSrc(variante.eje);
    return () => {
      cancelled = true;
      iconRef.current = null;
    };
  }, [open, variante]);

  const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);
  const filledSections = SECTIONS.filter((section) => sectionHasData(section, form));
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

  if (!open || !variante) return null;

  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }));
  const setAccion = (id, key) => (value) =>
    setForm((previous) => ({ ...previous, acciones: { ...previous.acciones, [id]: { ...previous.acciones[id], [key]: value } } }));
  const fieldId = (key) => `${baseId}-${key}`;

  const textInput = (key, label, { type = "text", inputMode, autoComplete = "off", help, placeholder, className = "", value, onChange } = {}) => (
    <Field id={fieldId(key)} label={label} help={help} hint={formatHints[key]?.(form[key]) || ""} className={className}>
      {(describedBy) => (
        <input
          id={fieldId(key)}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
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

  // Detalle de cada casilla tildada (cómo se lo vio, lugares frecuentes)
  const checkedDetails = (options, selected) =>
    options
      .filter((option) => option.detailKey && selected.includes(option.value))
      .map((option) => (
        <div key={option.detailKey} className="md:col-span-2">
          {textInput(option.detailKey, option.detailLabel ?? `${option.formLabel ?? option.label} (detalle)`)}
        </div>
      ));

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
    setForm(emptyForm);
    setBaseline(emptyForm);
    setConfirm(null);
    setOpenSections(new Set([SECTIONS[0].id]));
    setPhotoHint("");
    setGenerated(false);
    setStatus("Formulario limpio: se borraron todos los datos.");
  };

  const choosePhoto = async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    // Se vacía el input: el archivo elegido no queda referenciado en el formulario
    input.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoHint("El archivo elegido no es una imagen.");
      return;
    }
    try {
      set("foto")(await reducePhoto(file));
      setPhotoHint("");
      setStatus("Fotografía agregada al informe.");
    } catch {
      setPhotoHint("No se pudo leer la imagen. Probá con otra foto (JPG o PNG).");
    }
  };

  const removePhoto = () => {
    set("foto")(null);
    setStatus("Fotografía quitada del informe.");
    photoInputRef.current?.focus();
  };

  // jsPDF se carga recién al generar, para no sumar peso a la vista Protocolos
  const buildPdf = async () => {
    const { createParaderoPdf } = await import("../../lib/paraderoPdf");
    return createParaderoPdf(form, variante, { icono: iconRef.current });
  };

  const sendReminder = `Recordá enviarlo por mail a ${PARADERO_EMAIL} con el número de incidente del 911.`;

  const downloadPdf = async () => {
    setBusy(true);
    try {
      const doc = await buildPdf();
      doc.save(variante.filename);
      guardarDatosSesion({ escuela: form.escuela });
      setGenerated(true);
      if (step && !step.done && missingSections.length === 0) {
        step.onComplete();
        setStatus(`PDF generado: ${variante.filename}. ${step.label} marcado como completado. ${sendReminder}`);
      } else {
        setStatus(`PDF generado: ${variante.filename}. ${sendReminder}`);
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
        doc.save(variante.filename);
        setGenerated(true);
        setStatus("El navegador bloqueó la ventana de impresión: se descargó el PDF para imprimirlo.");
        return;
      }
      doc.autoPrint();
      const url = doc.output("bloburl");
      printWindow.location.href = url;
      // El PDF queda solo en memoria del navegador; la URL se libera después de imprimir
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setGenerated(true);
      setStatus("Se abrió el PDF para imprimir.");
    } catch {
      printWindow?.close();
      setStatus("No se pudo preparar la impresión. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const blankLink = (className) => (
    <a
      href={paraderoBlankHref(variante)}
      download
      className={className}
      aria-label={`Descargar informe en blanco (PDF del Protocolo ${variante.id})`}
    >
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
      eyebrow={`Protocolo ${variante.id}`}
      title="Informe por Averiguación de Paradero"
      accentColor={variante.color}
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
        {/* Membrete de la variante: color e ícono del eje y protocolo de origen, como en el PDF */}
        <div className="flex items-center gap-3 rounded-lg p-4 md:gap-4" style={{ backgroundColor: variante.color, color: variante.textColor }}>
          <img src={ejeIconSrc(variante.eje)} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full bg-white" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase leading-4 tracking-[0.04em]">{variante.kicker}</p>
            <p className="mt-1 text-sm italic leading-5">{variante.subtitulo}</p>
          </div>
        </div>

        <aside aria-labelledby={`${baseId}-uso`} className="mt-4 rounded-lg border border-ds-n-200 border-l-4 border-l-ds-amber-400 bg-white p-4">
          <h3 id={`${baseId}-uso`} className="text-base font-bold leading-6 text-ds-navy-900">
            ¿Cuándo se confecciona este informe?
          </h3>
          <p className="mt-1 text-sm leading-[22px] text-ds-n-900 md:text-base md:leading-6">{variante.aviso}</p>
          <p className="mt-2 text-sm leading-[22px] text-ds-n-900 md:text-base md:leading-6">{PARADERO_AVISO_COMUN}</p>
        </aside>

        <div className="mt-4 overflow-hidden rounded-lg border border-ds-n-200 bg-white">
          {SECTIONS.map((section, index) => (
            <AccordionSection
              key={section.id}
              section={section}
              index={index}
              idPrefix="paradero"
              marker={section.marker}
              open={openSections.has(section.id)}
              filled={filledSections.includes(section)}
              onToggle={() => toggleSection(section.id)}
            >
              <div className="grid gap-5 md:grid-cols-2">{renderSection(section.id)}</div>
            </AccordionSection>
          ))}
        </div>

        {/* Desde Protocolos: aviso cuando el informe está completo (al generar el PDF se marca el paso) o el paso ya se marcó */}
        {step ? (
          step.done ? (
            <p className="mt-5 flex gap-3 rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-4 text-sm font-semibold leading-[22px] text-ds-green-800 md:text-base md:leading-6">
              <CircleCheck size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              {step.label} completado.
            </p>
          ) : missingSections.length ? null : (
            <p className="mt-5 flex gap-3 rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-4 text-sm font-semibold leading-[22px] text-ds-green-800 md:text-base md:leading-6">
              <CircleCheck size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
              Informe completo: al generar el PDF, el {step.label.toLowerCase()} se marca como completado.
            </p>
          )
        ) : null}

        {/* Después de generar: el informe se envía por mail con el número de incidente del 911 */}
        {generated ? (
          <div className="mt-5 flex gap-3 rounded-lg border border-ds-n-200 border-l-4 border-l-ds-amber-400 bg-white p-4 text-sm leading-[22px] text-ds-n-900 md:text-base md:leading-6">
            <Mail size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-ds-navy-900" />
            <div className="min-w-0">
              <p className="font-bold text-ds-navy-900">Enviá el PDF al Equipo Técnico Central de la DAE</p>
              <p className="mt-1">
                Mandalo por mail a{" "}
                <a
                  href={`mailto:${PARADERO_EMAIL}`}
                  className="break-all font-semibold text-ds-navy-700 underline underline-offset-2 hover:text-ds-navy-900 focus-visible:shadow-ds-focus focus-visible:outline-none"
                >
                  {PARADERO_EMAIL}
                </a>
                . En el informe debe constar el número de incidente del 911.
              </p>
              {hasValue(form.incidente911) ? null : (
                <p className="mt-1 font-semibold text-ds-amber-800">Todavía no cargaste el número de incidente del 911.</p>
              )}
            </div>
          </div>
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
      case "encabezado":
        return (
          <>
            {textInput("informeNumero", "N° de informe")}
            {textInput("incidente911", "Constancia del llamado al 911 (número de incidente)", {
              help: "Número de incidente asignado al hacer la denuncia.",
            })}
            {textInput("fechaConfeccion", "Fecha de confección", { type: "date" })}
            {textInput("horaConfeccion", "Hora de confección", { type: "time" })}
          </>
        );
      case "institucion":
        return (
          <>
            {textInput("escuela", "Escuela", { autoComplete: "organization", className: "md:col-span-2" })}
            {textInput("directivo", "Directivo a cargo")}
            {textInput("escuelaTelefono", "Teléfono", { type: "tel", inputMode: "tel" })}
            {textInput("escuelaDireccion", "Dirección", { className: "md:col-span-2" })}
            {textInput("escuelaMail", "Correo electrónico", { type: "email", inputMode: "email", className: "md:col-span-2" })}
          </>
        );
      case "acciones":
        return variante.acciones.map((accion) => {
          const fila = form.acciones[accion.id] ?? { registro: "", responsable: "", observacion: "" };
          const key = (campo) => `accion-${accion.id}-${campo}`;
          return (
            <fieldset key={accion.id} className="min-w-0 rounded-md border border-ds-n-200 p-4 md:col-span-2">
              <legend className="px-1 text-base font-bold leading-6 text-ds-navy-900">{accion.label}</legend>
              <div className="grid gap-4 md:grid-cols-2">
                {textArea(key("registro"), "Registro de lo actuado", { rows: 3, value: fila.registro, onChange: setAccion(accion.id, "registro") })}
                {textInput(key("responsable"), "Responsable", { value: fila.responsable, onChange: setAccion(accion.id, "responsable") })}
                {textInput(key("observacion"), "Observación", { value: fila.observacion, onChange: setAccion(accion.id, "observacion") })}
              </div>
            </fieldset>
          );
        });
      case "nna":
        return (
          <>
            {textInput("nnaNombre", "Apellido y nombre", { className: "md:col-span-2" })}
            {textInput("nnaDni", "DNI", { inputMode: "numeric" })}
            {textInput("nnaFechaNacimiento", "Fecha de nacimiento", { type: "date" })}
            {textInput("nnaEdad", "Edad", { inputMode: "numeric" })}
            {textInput("nnaNacionalidad", "Nacionalidad")}
            <div className="md:col-span-2">
              <p id={fieldId("foto-titulo")} className="block text-sm font-bold leading-5 text-ds-navy-900">
                Fotografía reciente (opcional)
              </p>
              <p id={fieldId("foto-ayuda")} className={HELP_CLASS}>
                Si se encuentra disponible; no demorar el informe si no se posee. La foto se achica y se incluye solo en el PDF: no se
                guarda ni se sube a ningún lado.
              </p>
              {form.foto ? (
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <img
                    src={form.foto}
                    alt="Fotografía cargada para el informe"
                    className="max-h-48 w-auto max-w-full rounded-md border border-ds-n-200 object-contain"
                  />
                  <button type="button" onClick={removePhoto} className={SECONDARY_BUTTON}>
                    <Trash2 size={20} strokeWidth={2} aria-hidden="true" />
                    Quitar fotografía
                  </button>
                </div>
              ) : null}
              <label className={`${SECONDARY_BUTTON} mt-3 cursor-pointer has-[:focus-visible]:shadow-ds-focus`}>
                <ImagePlus size={20} strokeWidth={2} aria-hidden="true" />
                {form.foto ? "Cambiar fotografía" : "Elegir fotografía"}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  aria-describedby={`${fieldId("foto-ayuda")} ${fieldId("foto-aviso")}`}
                  onChange={choosePhoto}
                  className="sr-only"
                />
              </label>
              <p id={fieldId("foto-aviso")} aria-live="polite" className={photoHint ? "mt-1.5 text-sm leading-5 text-ds-amber-800" : "sr-only"}>
                {photoHint}
              </p>
            </div>
          </>
        );
      case "fisica":
        return (
          <>
            <p className={`${HELP_CLASS} mt-0 md:col-span-2`}>Consignar los datos de la forma más precisa posible.</p>
            {textInput("altura", "Altura")}
            {textInput("peso", "Peso")}
            {textInput("contextura", "Contextura")}
            {textInput("colorPiel", "Color de piel")}
            {textInput("colorOjos", "Color de ojos")}
            {textInput("cabello", "Cabello")}
            {textArea("senas", "Señas particulares", { rows: 3, help: "Tatuajes, piercings, lunares, cicatrices, etc." })}
          </>
        );
      case "vestimenta":
        return (
          <>
            {textInput("vestSuperior", "Parte superior")}
            {textInput("vestInferior", "Parte inferior")}
            {textInput("calzado", "Calzado")}
            {textInput("vestOtros", "Otros elementos")}
          </>
        );
      case "circunstancias":
        return (
          <>
            {textInput("ausenciaFecha", "Fecha estimada", { type: "date" })}
            {textInput("ausenciaHora", "Hora estimada", { type: "time" })}
            {textInput("ultimaPersona", "Última persona que lo/la vio", { className: "md:col-span-2" })}
            {textInput("lugar", "Lugar", { className: "md:col-span-2" })}
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("comoSeVio")}
                legend="Precisar, si es posible, cómo y con quién se vio al estudiante por última vez"
                options={COMO_SE_VIO}
                value={form.comoSeVio}
                onChange={set("comoSeVio")}
                multiple
                columns="sm:grid-cols-2"
              />
            </div>
            {checkedDetails(COMO_SE_VIO, form.comoSeVio)}
          </>
        );
      case "busqueda":
        return (
          <>
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("lugares")}
                legend="Lugares frecuentes"
                options={LUGARES_FRECUENTES}
                value={form.lugares}
                onChange={set("lugares")}
                multiple
                columns="grid-cols-2 sm:grid-cols-3"
              />
              <p className={HELP_CLASS}>Tildá los que correspondan y detallá los datos con la mayor precisión posible.</p>
            </div>
            {checkedDetails(LUGARES_FRECUENTES, form.lugares)}
            <h4 className="text-base font-bold leading-6 text-ds-navy-900 md:col-span-2">
              Redes sociales <span className="text-sm font-normal text-ds-n-700">(usuario y/o número de teléfono)</span>
            </h4>
            {REDES_SOCIALES.map((red) => (
              <div key={red.key}>{textInput(red.key, red.label)}</div>
            ))}
          </>
        );
      case "riesgo":
        return (
          <>
            {textInput("ausentismoProlongado", "Ausentismo prolongado")}
            {textInput("cantidadFaltas", "Cantidad de faltas", { inputMode: "numeric" })}
            {textInput("saludMental", "Diagnóstico de salud mental (¿Cuál?)")}
            {textInput("medicacion", "Medicación diaria (¿Cuál?)")}
            {textInput("autolesiones", "Conductas autolesivas")}
            {textInput("consumo", "Consumo problemático")}
            {textInput("sustancias", "Sustancias", { className: "md:col-span-2" })}
            <div className="md:col-span-2">
              <ChoiceGroup
                name={fieldId("riesgos")}
                legend="Riesgos específicos"
                options={RIESGOS}
                value={form.riesgos}
                onChange={set("riesgos")}
                multiple
                columns="sm:grid-cols-2"
              />
            </div>
            {form.riesgos.includes("otro") ? textInput("riesgoOtro", "Especificar otro riesgo", { className: "md:col-span-2" }) : null}
            {textArea("observaciones", "Observaciones", { rows: 4 })}
          </>
        );
      case "contexto":
        return (
          <>
            {textArea("situacionEmocional", "Situación emocional previa a la ausencia")}
            {textArea("manifestaciones", "Manifestaciones realizadas antes de su ausencia")}
            {textArea("conflictos", "Conflictos recientes")}
            {textArea("personasPosibles", "Personas con quienes podría encontrarse")}
          </>
        );
      case "firma":
        return (
          <>
            {textInput("firmaAclaracion", "Aclaración (nombre y apellido del directivo)", { className: "md:col-span-2" })}
            <div className="md:col-span-2">
              <SignaturePad label="Firma del directivo (opcional)" value={form.firma} onChange={set("firma")} />
            </div>
            <p className={`${HELP_CLASS} mt-0 md:col-span-2`}>El sello de la institución se coloca a mano sobre el informe impreso.</p>
          </>
        );
      default:
        return null;
    }
  }
}
