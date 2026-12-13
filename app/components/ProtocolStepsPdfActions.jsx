"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Printer } from "lucide-react";
import Sheet from "./protocolos/Sheet";
import SignaturePad from "./protocolos/SignaturePad";
import { buildPrintableHtml, createProtocolPdf } from "../lib/protocolPdf";

const STORAGE_KEY = "protocolos-pdf-datos";

const ACTION_LABELS = { download: "Descargar", print: "Imprimir" };

// Compartidos con el formulario del Anexo I (anexos/ActaFormModal.jsx)
export const INPUT_CLASS =
  "mt-2 h-12 w-full rounded-md border-[1.5px] border-ds-n-300 bg-white px-4 text-base text-ds-n-900 outline-none transition-colors placeholder:text-ds-n-600 focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus";

export const LABEL_CLASS = "block text-sm font-bold leading-5 text-ds-navy-900";

function pad2(value) {
  return String(value).padStart(2, "0");
}

// Fecha y hora locales en el formato de los inputs date ("aaaa-mm-dd") y time ("HH:mm")
function getNowFields() {
  const now = new Date();
  return {
    fecha: `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`,
    hora: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
  };
}

function readStoredFields() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    // Los datos guardados antes de agregar "cargo" no lo tienen: arranca vacío
    return { escuela: String(stored.escuela ?? ""), profesional: String(stored.profesional ?? ""), cargo: String(stored.cargo ?? "") };
  } catch {
    return { escuela: "", profesional: "", cargo: "" };
  }
}

function storeFields({ escuela, profesional, cargo }) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ escuela, profesional, cargo }));
  } catch {}
}

function DocumentDataDialog({ action, fields, onChange, signature, onSignatureChange, onCancel, onConfirm }) {
  const baseId = useId();
  const formId = `${baseId}-form`;
  const actionLabel = ACTION_LABELS[action];

  // Portal al body: el diálogo puede abrirse desde otro modal ("Resumen de pasos").
  // El contenedor corta la propagación del teclado para que el modal de abajo no atrape el foco ni se cierre con Esc.
  return createPortal(
    <div onKeyDown={(event) => event.stopPropagation()}>
      <Sheet
        open
        onClose={onCancel}
        titleId={`${baseId}-title`}
        title="Datos del documento"
        widthClassName="md:max-w-[560px]"
        autoFocusClose={false}
        footer={
          <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="h-12 rounded-md border-2 border-ds-navy-900 bg-white px-6 text-sm font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form={formId}
              className="flex h-12 items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-6 text-sm font-bold text-white transition-colors hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none"
            >
              {action === "print" ? <Printer size={18} strokeWidth={2} aria-hidden="true" /> : <Download size={18} strokeWidth={2} aria-hidden="true" />}
              {actionLabel}
            </button>
          </div>
        }
      >
        <form
          id={formId}
          className="grid gap-5 px-5 pb-6 pt-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:px-7"
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm();
          }}
        >
          <p className="text-sm leading-5 text-ds-n-700 md:col-span-2">
            Todos los campos son opcionales: los que queden vacíos salen como una línea en blanco para completar a mano.
          </p>
          <div className="md:col-span-2">
            <label htmlFor={`${baseId}-escuela`} className={LABEL_CLASS}>
              Escuela
            </label>
            <input
              id={`${baseId}-escuela`}
              data-autofocus
              type="text"
              autoComplete="organization"
              value={fields.escuela}
              onChange={(event) => onChange("escuela", event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-fecha`} className={LABEL_CLASS}>
              Fecha
            </label>
            <input
              id={`${baseId}-fecha`}
              type="date"
              value={fields.fecha}
              onChange={(event) => onChange("fecha", event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-hora`} className={LABEL_CLASS}>
              Hora
            </label>
            <input
              id={`${baseId}-hora`}
              type="time"
              value={fields.hora}
              onChange={(event) => onChange("hora", event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor={`${baseId}-profesional`} className={LABEL_CLASS}>
              Profesional que interviene
            </label>
            <input
              id={`${baseId}-profesional`}
              type="text"
              autoComplete="name"
              value={fields.profesional}
              onChange={(event) => onChange("profesional", event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor={`${baseId}-cargo`} className={LABEL_CLASS}>
              Cargo o función
            </label>
            <input
              id={`${baseId}-cargo`}
              type="text"
              autoComplete="organization-title"
              maxLength={80}
              placeholder="Ej.: Directivo, Equipo de orientación"
              value={fields.cargo}
              onChange={(event) => onChange("cargo", event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="md:col-span-2">
            <SignaturePad value={signature} onChange={onSignatureChange} />
          </div>
        </form>
      </Sheet>
    </div>,
    document.body
  );
}

export default function ProtocolStepsPdfActions({
  documentTitle,
  filename,
  blocks = [],
  ejeNumero = null,
  ejeNombre = "",
  titulo = "",
  disabled = false,
  variant = "default",
}) {
  const logoRef = useRef(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [fields, setFields] = useState({ escuela: "", fecha: "", hora: "", profesional: "", cargo: "" });
  // Firma (PNG en dataURL): solo vive mientras el diálogo está abierto; nunca se guarda en ningún storage
  const [signature, setSignature] = useState(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      logoRef.current = { data: canvas.toDataURL("image/png"), width: img.naturalWidth, height: img.naturalHeight };
    };
    img.src = "/logo-dae.png";
  }, []);

  const isDisabled = disabled || !blocks.length;

  const openDialog = (action) => {
    if (isDisabled) return;
    // Escuela, profesional y cargo se recuerdan; fecha y hora siempre arrancan en el momento actual
    setFields({ ...readStoredFields(), ...getNowFields() });
    setSignature(null);
    setPendingAction(action);
  };

  const getDocumentOptions = () => ({
    blocks,
    ejeNumero,
    ejeNombre,
    titulo: titulo || documentTitle,
    fields,
    signature,
  });

  const downloadPdf = () => {
    const doc = createProtocolPdf({ ...getDocumentOptions(), logo: logoRef.current });
    doc.save(filename);
  };

  const printDocument = () => {
    // Se abre dentro del gesto del usuario (envío del formulario) para que el navegador no la bloquee
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      downloadPdf();
      return;
    }
    printWindow.document.open();
    printWindow.document.write(buildPrintableHtml({ ...getDocumentOptions(), logoUrl: `${window.location.origin}/logo-dae.png` }));
    printWindow.document.close();
  };

  const handleConfirm = () => {
    storeFields(fields);
    if (pendingAction === "print") printDocument();
    else downloadPdf();
    setSignature(null);
    setPendingAction(null);
  };

  const closeDialog = () => {
    setSignature(null);
    setPendingAction(null);
  };

  const dialog = pendingAction ? (
    <DocumentDataDialog
      action={pendingAction}
      fields={fields}
      onChange={(key, value) => setFields((previous) => ({ ...previous, [key]: value }))}
      signature={signature}
      onSignatureChange={setSignature}
      onCancel={closeDialog}
      onConfirm={handleConfirm}
    />
  ) : null;

  const handleDownload = () => openDialog("download");
  const handlePrint = () => openDialog("print");

  const outline =
    "flex items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white text-sm font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

  if (variant === "icons") {
    return (
      <>
        <button type="button" onClick={handleDownload} disabled={isDisabled} aria-label="Descargar PDF" className={`${outline} h-11 w-11`}>
          <Download size={20} strokeWidth={2} aria-hidden="true" />
        </button>
        <button type="button" onClick={handlePrint} disabled={isDisabled} aria-label="Imprimir PDF" className={`${outline} h-11 w-11`}>
          <Printer size={20} strokeWidth={2} aria-hidden="true" />
        </button>
        {dialog}
      </>
    );
  }

  if (variant === "download") {
    return (
      <>
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDisabled}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-5 text-sm font-bold text-white hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:opacity-50 sm:w-auto"
        >
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          Descargar PDF
        </button>
        {dialog}
      </>
    );
  }

  if (variant === "card" || variant === "footer") {
    return (
      <div className={variant === "card" ? "grid grid-cols-2 gap-2" : "flex gap-3"}>
        <button type="button" onClick={handleDownload} disabled={isDisabled} className={`${outline} h-11 px-3 ${variant === "footer" ? "flex-1 md:flex-none md:px-4" : ""}`}>
          <Download size={18} strokeWidth={2} aria-hidden="true" />
          Descargar PDF
        </button>
        <button type="button" onClick={handlePrint} disabled={isDisabled} className={`${outline} h-11 px-3 ${variant === "footer" ? "flex-1 md:flex-none md:px-4" : ""}`}>
          <Printer size={18} strokeWidth={2} aria-hidden="true" />
          Imprimir PDF
        </button>
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={handleDownload}
        disabled={isDisabled}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tracking-tight text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Descargar PDF
      </button>
      <button
        type="button"
        onClick={handlePrint}
        disabled={isDisabled}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tracking-tight text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Imprimir PDF
      </button>
      {dialog}
    </div>
  );
}
