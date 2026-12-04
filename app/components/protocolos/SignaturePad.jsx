"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Eraser, Undo2 } from "lucide-react";

const INK = "#212651";
const LINE_WIDTH = 2.5;
const EXPORT_MARGIN = 8;

// Trazo suave: curvas cuadráticas entre los puntos medios; un solo punto se dibuja como un círculo.
function drawStroke(ctx, points, scale) {
  if (!points.length) return;
  const p = points.map((point) => ({ x: point.x * scale, y: point.y * scale }));
  if (p.length === 1) {
    ctx.beginPath();
    ctx.arc(p[0].x, p[0].y, LINE_WIDTH / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let index = 1; index < p.length - 1; index += 1) {
    const midX = (p[index].x + p[index + 1].x) / 2;
    const midY = (p[index].y + p[index + 1].y) / 2;
    ctx.quadraticCurveTo(p[index].x, p[index].y, midX, midY);
  }
  const last = p[p.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

// Campo de firma manuscrita (dedo, mouse o lápiz). Los trazos se guardan como puntos y se redibujan al
// cambiar el tamaño (rotar el celular) o al deshacer. onChange recibe un PNG transparente recortado o null.
export default function SignaturePad({ value = null, onChange, disabled = false, label = "Firma del profesional (opcional)" }) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const helpId = `${baseId}-help`;
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  // strokes: [[{ x, y }]] en px CSS del tamaño en que se empezó a firmar (baseSize)
  const strokesRef = useRef([]);
  const currentRef = useRef(null);
  const baseSizeRef = useRef(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const frameRef = useRef(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const [drawing, setDrawing] = useState(false);

  // Escala uniforme respecto del tamaño original: la firma conserva su proporción al redimensionar
  const getScale = () => {
    const base = baseSizeRef.current;
    const { width, height } = sizeRef.current;
    if (!base || !base.width || !base.height) return 1;
    return Math.min(width / base.width, height / base.height);
  };

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width, height, dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const scale = getScale();
    strokesRef.current.forEach((stroke) => drawStroke(ctx, stroke, scale));
    if (currentRef.current) drawStroke(ctx, currentRef.current, scale);
  }, []);

  const scheduleRedraw = () => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      redraw();
    });
  };

  // Tamaño del canvas = contenedor × devicePixelRatio; se recalcula con ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;
    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      redraw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
  }, [redraw]);

  // PNG transparente recortado al contorno de los trazos (+ 8 px de margen)
  const exportSignature = () => {
    const canvas = canvasRef.current;
    const strokes = strokesRef.current;
    if (!canvas || !strokes.length) return null;
    const scale = getScale();
    const { width, height, dpr } = sizeRef.current;
    const points = strokes.flat();
    const pad = EXPORT_MARGIN + LINE_WIDTH / 2;
    const minX = Math.max(0, Math.min(...points.map((point) => point.x * scale)) - pad);
    const minY = Math.max(0, Math.min(...points.map((point) => point.y * scale)) - pad);
    const maxX = Math.min(width, Math.max(...points.map((point) => point.x * scale)) + pad);
    const maxY = Math.min(height, Math.max(...points.map((point) => point.y * scale)) + pad);
    const cropWidth = Math.max(1, Math.round((maxX - minX) * dpr));
    const cropHeight = Math.max(1, Math.round((maxY - minY) * dpr));
    const output = document.createElement("canvas");
    output.width = cropWidth;
    output.height = cropHeight;
    output.getContext("2d").drawImage(canvas, Math.round(minX * dpr), Math.round(minY * dpr), cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    return output.toDataURL("image/png");
  };

  const emitChange = () => {
    setStrokeCount(strokesRef.current.length);
    onChange?.(exportSignature());
  };

  // Si el valor se limpia desde afuera (p. ej. al cerrar el diálogo), se borran los trazos
  useEffect(() => {
    if (value === null && strokesRef.current.length && !currentRef.current) {
      strokesRef.current = [];
      setStrokeCount(0);
      redraw();
    }
  }, [value, redraw]);

  const toPoint = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = getScale() || 1;
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  };

  const handlePointerDown = (event) => {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    canvasRef.current.setPointerCapture(event.pointerId);
    if (!baseSizeRef.current) baseSizeRef.current = { width: sizeRef.current.width, height: sizeRef.current.height };
    currentRef.current = [toPoint(event)];
    setDrawing(true);
    scheduleRedraw();
  };

  const handlePointerMove = (event) => {
    if (!currentRef.current) return;
    event.preventDefault();
    // Eventos agrupados: más puntos en movimientos rápidos (lápiz / dedo)
    const events = typeof event.nativeEvent.getCoalescedEvents === "function" ? event.nativeEvent.getCoalescedEvents() : [];
    (events.length ? events : [event]).forEach((item) => currentRef.current.push(toPoint(item)));
    scheduleRedraw();
  };

  const finishStroke = (event) => {
    if (!currentRef.current) return;
    if (canvasRef.current?.hasPointerCapture(event.pointerId)) canvasRef.current.releasePointerCapture(event.pointerId);
    strokesRef.current = [...strokesRef.current, currentRef.current];
    currentRef.current = null;
    setDrawing(false);
    redraw();
    emitChange();
  };

  const clear = () => {
    strokesRef.current = [];
    baseSizeRef.current = null;
    redraw();
    setStrokeCount(0);
    onChange?.(null);
  };

  const undo = () => {
    strokesRef.current = strokesRef.current.slice(0, -1);
    if (!strokesRef.current.length) baseSizeRef.current = null;
    redraw();
    emitChange();
  };

  const hasInk = strokeCount > 0;
  const secondary =
    "inline-flex h-11 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-sm font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="block text-sm font-bold leading-5 text-ds-navy-900">
        {label}
      </p>
      <div
        ref={containerRef}
        className={`relative mt-2 h-40 w-full overflow-hidden rounded-md border-[1.5px] border-dashed border-ds-n-300 bg-white md:h-[180px] ${
          disabled ? "opacity-50" : ""
        }`}
      >
        {/* Línea guía y ayuda: fuera del canvas, no salen en la imagen exportada */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-10 border-b border-ds-n-300" />
        {!hasInk && !drawing ? (
          <p aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 text-center text-sm text-ds-n-600">
            Firmá acá con el dedo o el mouse
          </p>
        ) : null}
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={hasInk ? "Campo de firma (firmado)" : "Campo de firma"}
          aria-describedby={helpId}
          // Solo el canvas bloquea el gesto táctil: el resto de la hoja sigue desplazándose
          style={{ touchAction: "none" }}
          className={`absolute inset-0 h-full w-full ${disabled ? "cursor-not-allowed" : "cursor-crosshair"}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
      </div>
      <p id={helpId} className="mt-2 text-sm leading-5 text-ds-n-700">
        La firma es opcional. Si no podés firmar acá, podés imprimir el acta y firmarla a mano.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={clear} disabled={disabled || !hasInk} className={secondary}>
          <Eraser size={18} strokeWidth={2} aria-hidden="true" />
          Borrar
        </button>
        <button type="button" onClick={undo} disabled={disabled || !hasInk} className={secondary}>
          <Undo2 size={18} strokeWidth={2} aria-hidden="true" />
          Deshacer último trazo
        </button>
      </div>
    </div>
  );
}
