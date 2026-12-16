"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, FileText, Loader2, Minus, MoveHorizontal, Plus } from "lucide-react";
import Sheet from "../protocolos/Sheet";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./AnexoCard";

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
// Margen del visor alrededor de la hoja (px) al ajustar al ancho
const VIEWER_GUTTER = 32;
// Tope de píxeles del canvas: iOS no dibuja canvas de más de ~16,7 millones de píxeles
const MAX_CANVAS_PIXELS = 16_000_000;

const TOOL_BUTTON =
  "inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md border-[1.5px] border-ds-n-300 bg-white px-2.5 text-sm font-semibold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white";

// pdf.js se descarga recién al abrir el visor (import dinámico) y se reutiliza en las siguientes aperturas.
// Se usa el build "legacy" para que funcione también en Safari/iOS y Android más viejos.
let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs")
      .then((pdfjs) => {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
        return pdfjs;
      })
      .catch((error) => {
        pdfjsPromise = null;
        throw error;
      });
  }
  return pdfjsPromise;
}

function nextZoom(scale, direction) {
  const candidates = direction > 0 ? ZOOM_STEPS.filter((step) => step > scale + 0.01) : ZOOM_STEPS.filter((step) => step < scale - 0.01);
  if (!candidates.length) return scale;
  return direction > 0 ? candidates[0] : candidates[candidates.length - 1];
}

export default function PdfViewerModal({ anexo, onClose }) {
  const open = Boolean(anexo);
  const viewerRef = useRef(null);
  const canvasRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [status, setStatus] = useState("loading");
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  // true: la escala sigue al ancho del visor (al abrir y con "Ajustar al ancho")
  const [fitWidth, setFitWidth] = useState(true);
  const [pageWidth, setPageWidth] = useState(0);
  const totalPages = pdf?.numPages ?? anexo?.paginas ?? 0;

  // Carga del documento cada vez que se abre un anexo
  useEffect(() => {
    if (!anexo) return undefined;
    let cancelled = false;
    let loadingTask = null;
    setPdf(null);
    setPageWidth(0);
    setStatus("loading");
    setPageNumber(1);
    setFitWidth(true);

    loadPdfjs()
      .then((pdfjs) => {
        if (cancelled) return null;
        loadingTask = pdfjs.getDocument({ url: anexo.href });
        return loadingTask.promise;
      })
      .then((doc) => {
        if (cancelled || !doc) return;
        setPdf(doc);
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      loadingTask?.destroy();
    };
  }, [anexo]);

  // Ancho de la página actual a escala 1 (para "Ajustar al ancho")
  useEffect(() => {
    if (!pdf) return undefined;
    let cancelled = false;
    pdf
      .getPage(pageNumber)
      .then((page) => {
        if (!cancelled) setPageWidth(page.getViewport({ scale: 1 }).width);
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [pdf, pageNumber]);

  const fitToViewer = useCallback(() => {
    const viewer = viewerRef.current;
    if (!viewer || !pageWidth) return;
    const available = viewer.clientWidth - VIEWER_GUTTER;
    if (available <= 0) return;
    setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, available / pageWidth)));
  }, [pageWidth]);

  useEffect(() => {
    if (!fitWidth) return undefined;
    fitToViewer();
    const viewer = viewerRef.current;
    if (!viewer || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => fitToViewer());
    observer.observe(viewer);
    return () => observer.disconnect();
  }, [fitWidth, fitToViewer, status]);

  // Dibujo de la página actual en el canvas (con "Ajustar al ancho", recién cuando se conoce el ancho de la hoja)
  const canRender = Boolean(pdf) && (!fitWidth || pageWidth > 0);
  useEffect(() => {
    if (!canRender) return undefined;
    let cancelled = false;
    let renderTask = null;

    pdf
      .getPage(pageNumber)
      .then((page) => {
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return null;
        const viewport = page.getViewport({ scale });
        const pixelRatio = window.devicePixelRatio || 1;
        const maxRatio = Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height));
        const outputScale = Math.max(0.5, Math.min(pixelRatio, maxRatio));
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const context = canvas.getContext("2d");
        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
        });
        return renderTask.promise;
      })
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((error) => {
        if (cancelled || error?.name === "RenderingCancelledException") return;
        setStatus("error");
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdf, pageNumber, scale, canRender]);

  // Al cambiar de página, el visor vuelve al inicio de la hoja
  useEffect(() => {
    viewerRef.current?.scrollTo({ top: 0 });
  }, [pageNumber]);

  const goToPage = (delta) => {
    setPageNumber((current) => Math.min(totalPages, Math.max(1, current + delta)));
  };

  const zoom = (direction) => {
    setFitWidth(false);
    setScale((current) => nextZoom(current, direction));
  };

  if (!anexo) return null;

  const isReady = status === "ready";
  const controlsDisabled = !pdf || status === "error";
  // Nombre del documento en el encabezado: "Anexo II" o, para otros PDF (el modelo de Acta), su `etiqueta`
  const etiqueta = anexo.etiqueta ?? `Anexo ${anexo.numero}`;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      titleId="anexo-visor-titulo"
      accentColor={anexo.accent}
      accentWidth={6}
      widthClassName="md:max-w-[1040px]"
      backdropClassName="bg-[color-mix(in_srgb,var(--ds-navy-900)_62%,transparent)]"
      panelClassName="h-[94vh] md:h-[92vh] md:rounded-lg"
      bodyClassName="flex flex-col overflow-hidden"
      icon={
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full text-white md:h-12 md:w-12"
          style={{ backgroundColor: anexo.accent }}
        >
          <FileText size={22} strokeWidth={2} aria-hidden="true" />
        </span>
      }
      eyebrow={
        <>
          {etiqueta} · PDF · {anexo.paginas}
          <span className="md:hidden"> pág.</span>
          <span className="hidden md:inline"> {anexo.paginas === 1 ? "página" : "páginas"}</span>
        </>
      }
      title={anexo.titulo}
      footer={
        <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
          <a href={anexo.href} download={anexo.archivo} className={SECONDARY_BUTTON}>
            <Download size={20} strokeWidth={2} aria-hidden="true" />
            Descargar PDF
          </a>
          <button type="button" onClick={onClose} className={`${PRIMARY_BUTTON} md:ml-auto md:px-8`}>
            Cerrar
          </button>
        </div>
      }
    >
      <div
        role="toolbar"
        aria-label="Controles del documento"
        className="flex shrink-0 items-center justify-between gap-2 border-y border-ds-n-200 bg-ds-navy-50 px-3 py-2 md:px-7"
      >
        <div className="flex items-center gap-1.5 md:gap-2">
          <button
            type="button"
            className={TOOL_BUTTON}
            onClick={() => goToPage(-1)}
            disabled={controlsDisabled || pageNumber <= 1}
            aria-label="Página anterior"
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <p className="min-w-[72px] text-center text-sm font-semibold text-ds-navy-900" aria-live="polite">
            <span className="md:hidden">
              Pág. {pageNumber} de {totalPages}
            </span>
            <span className="hidden md:inline">
              Página {pageNumber} de {totalPages}
            </span>
          </p>
          <button
            type="button"
            className={TOOL_BUTTON}
            onClick={() => goToPage(1)}
            disabled={controlsDisabled || pageNumber >= totalPages}
            aria-label="Página siguiente"
          >
            <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 md:gap-2">
          <button
            type="button"
            className={TOOL_BUTTON}
            onClick={() => zoom(-1)}
            disabled={controlsDisabled || scale <= MIN_SCALE + 0.01}
            aria-label="Alejar"
          >
            <Minus size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="hidden min-w-[52px] text-center text-sm font-semibold text-ds-navy-900 md:inline" aria-live="polite">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            className={TOOL_BUTTON}
            onClick={() => zoom(1)}
            disabled={controlsDisabled || scale >= MAX_SCALE - 0.01}
            aria-label="Acercar"
          >
            <Plus size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${TOOL_BUTTON} ml-1 hidden px-3 md:inline-flex`}
            onClick={() => setFitWidth(true)}
            disabled={controlsDisabled}
            aria-pressed={fitWidth}
          >
            <MoveHorizontal size={18} strokeWidth={2} aria-hidden="true" />
            Ajustar al ancho
          </button>
        </div>
      </div>

      <div ref={viewerRef} className="relative min-h-0 flex-1 overflow-auto bg-ds-n-200" tabIndex={-1}>
        {status === "error" ? (
          <div className="flex min-h-full items-center justify-center p-6">
            <div role="alert" className="max-w-[420px] rounded-lg border border-ds-n-300 bg-white p-6 text-center">
              <AlertTriangle size={28} strokeWidth={2} className="mx-auto text-ds-amber-800" aria-hidden="true" />
              <p className="mt-3 text-base font-bold text-ds-navy-900">No se pudo mostrar el documento en pantalla</p>
              <p className="mt-2 text-sm leading-[22px] text-ds-n-700">
                Podés descargar el PDF original y abrirlo con el lector de tu dispositivo.
              </p>
              <a href={anexo.href} download={anexo.archivo} className={`${PRIMARY_BUTTON} mt-4 w-full`}>
                <Download size={20} strokeWidth={2} aria-hidden="true" />
                Descargar PDF
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* min-w-fit: con zoom, la hoja agranda el contenedor y el scroll horizontal no recorta el borde izquierdo */}
            <div className="flex min-h-full min-w-fit justify-center p-4">
              <canvas
                ref={canvasRef}
                className={`block bg-white shadow-ds-card ${isReady ? "" : "invisible"}`}
                role="img"
                aria-label={`Página ${pageNumber} de ${totalPages} de ${etiqueta}`}
              />
            </div>
            {status === "loading" ? (
              <div className="absolute inset-0 flex items-center justify-center" role="status">
                <Loader2 size={28} strokeWidth={2} className="animate-spin text-ds-navy-900 motion-reduce:animate-none" aria-hidden="true" />
                <span className="sr-only">Cargando documento…</span>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Sheet>
  );
}
