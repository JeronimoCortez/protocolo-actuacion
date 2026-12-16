"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Eye, Printer } from "lucide-react";
import PdfViewerModal from "../anexos/PdfViewerModal";
import { PRIMARY_BUTTON, SECONDARY_BUTTON, paginasLabel } from "../anexos/AnexoCard";

const CHIP = "inline-flex h-7 items-center rounded-[4px] bg-ds-navy-100 px-2.5 text-xs font-semibold text-ds-navy-900";

// Imprime el PDF del modelo tal cual (servido por /api/descargas). En escritorio se imprime desde un iframe oculto;
// en pantallas táctiles (donde los navegadores no imprimen PDF desde un iframe) se abre en una pestaña para imprimirlo
// desde el visor del dispositivo. Devuelve el mensaje para el lector de pantalla.
async function printStaticPdf(href) {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  // La pestaña se abre dentro del gesto del usuario para que el navegador no la bloquee
  const printWindow = touch ? window.open("", "_blank") : null;
  try {
    const response = await fetch(href);
    if (!response.ok) throw new Error("descarga");
    const url = URL.createObjectURL(new Blob([await response.arrayBuffer()], { type: "application/pdf" }));
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    if (touch) {
      if (!printWindow) return "El navegador bloqueó la pestaña: usá Descargar PDF para imprimirlo.";
      printWindow.location.href = url;
      return "Se abrió el PDF: imprimilo desde el visor.";
    }
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    frame.onload = () => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        window.open(url, "_blank");
      }
      window.setTimeout(() => frame.remove(), 60_000);
    };
    frame.src = url;
    document.body.appendChild(frame);
    return "Se abrió el diálogo de impresión.";
  } catch {
    printWindow?.close();
    return "No se pudo preparar la impresión. Probá de nuevo o usá Descargar PDF.";
  }
}

// Tarjeta del modelo vigente del Acta: vista previa de la hoja 1 y botones Visualizar, Descargar PDF e Imprimir.
// `modelo`: ACTA_MODELO de data/actaSituaciones.js (misma forma que un anexo, para reutilizar el visor de Anexos).
export default function ActaModeloCard({ modelo }) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  // Botón que abrió el visor: recibe el foco al cerrar (Safari no enfoca botones al hacer clic)
  const triggerRef = useRef(null);
  const titleId = `${modelo.id}-titulo`;

  useEffect(() => {
    if (viewerOpen) return;
    triggerRef.current?.focus();
    triggerRef.current = null;
  }, [viewerOpen]);

  const print = async () => {
    setBusy(true);
    setStatus(await printStaticPdf(modelo.href));
    setBusy(false);
  };

  return (
    <article aria-labelledby={titleId} className="overflow-hidden rounded-lg border border-ds-n-200 bg-white">
      <div className="h-[5px]" style={{ backgroundColor: modelo.accent }} aria-hidden="true" />
      <div className="flex flex-col gap-5 p-4 md:flex-row md:items-start md:gap-8 lg:p-6">
        <button
          type="button"
          onClick={(event) => {
            triggerRef.current = event.currentTarget;
            setViewerOpen(true);
          }}
          className="mx-auto block w-full max-w-[220px] shrink-0 overflow-hidden rounded-md border border-ds-n-200 bg-white shadow-ds-card transition-shadow hover:shadow-ds-raised focus-visible:shadow-ds-focus focus-visible:outline-none md:mx-0 md:w-[220px]"
          aria-label={`Ver la hoja 1 de ${modelo.titulo}`}
        >
          <img src={modelo.portada} alt="" width={795} height={1124} loading="lazy" decoding="async" className="h-auto w-full" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-navy-700">Modelo vigente</p>
          <h3 id={titleId} className="mt-1.5 text-lg font-bold leading-6 text-ds-navy-900 lg:text-xl lg:leading-7">
            {modelo.titulo}
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Datos del archivo">
            <li className={CHIP}>PDF</li>
            <li className={CHIP}>{paginasLabel(modelo.paginas)}</li>
          </ul>
          <p className="mt-3 text-sm leading-[22px] text-ds-n-700 lg:text-base lg:leading-6">{modelo.descripcion}</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <button
              type="button"
              onClick={(event) => {
                triggerRef.current = event.currentTarget;
                setViewerOpen(true);
              }}
              className={`${PRIMARY_BUTTON} col-span-2 sm:col-span-1`}
            >
              <Eye size={20} strokeWidth={2} aria-hidden="true" />
              Visualizar
            </button>
            <a href={modelo.href} download={modelo.archivo} className={SECONDARY_BUTTON}>
              <Download size={20} strokeWidth={2} aria-hidden="true" />
              Descargar PDF
            </a>
            <button type="button" onClick={print} disabled={busy} className={`${SECONDARY_BUTTON} disabled:opacity-50`}>
              <Printer size={20} strokeWidth={2} aria-hidden="true" />
              Imprimir
            </button>
          </div>
          <p role="status" aria-live="polite" className="sr-only">
            {status}
          </p>
        </div>
      </div>

      <PdfViewerModal anexo={viewerOpen ? modelo : null} onClose={() => setViewerOpen(false)} />
    </article>
  );
}
