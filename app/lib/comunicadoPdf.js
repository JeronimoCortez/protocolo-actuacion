import { jsPDF } from "jspdf";
import { hexToRgb } from "./protocolPdf";
import { itemsIncluidos, opcionesIniciales, splitCampos, valorCampo } from "../data/comunicado";

// Comunicados editables (data/comunicado.js) con el diseño de sus PDF estáticos (app/data/comunicados/). Los datos sin
// completar quedan en blanco (sin corchetes ni resaltado). Entra en una hoja A4: si el texto se desborda, la
// tipografía del cuerpo se achica de a poco y solo como último recurso pasa a una segunda hoja.

// Colores del proyecto (globals.css)
const NAVY = "#212651"; // --ds-navy-900: título, subtítulos, encabezados de ítems y firma
const TEXT = "#1F2433"; // --ds-n-900: cuerpo
const MUTED = "#5B6278"; // --ds-n-600: pie
const FIELD_LINE = "#9AA3BC"; // líneas para completar a mano, como en el original
// Franja de 11 colores (--ds-stripe-1 … --ds-stripe-11), dentro de los márgenes como en el original
const STRIPE_COLORS = ["#D74F4F", "#A7C958", "#6A984D", "#386640", "#1B52C0", "#3767A9", "#66A3D9", "#A0DAF5", "#593BB2", "#7E6BFE", "#B8B0FE"];

const X0 = 36;
const X1 = 559.2;
const WIDTH = X1 - X0;
const HEADER_TOP = 55.1;
const ITEM_INDENT = 28;
const BULLET_X = 14;
const CONTENT_BOTTOM = 792;
const NEXT_PAGE_TOP = 64;
const FOOTER_BASELINE = 820.4;
// Tipografía del cuerpo: la del original y el mínimo al que se achica antes de pasar a otra hoja
const BODY_SIZE = 10.5;
const MIN_BODY_SIZE = 9;
const SIZE_STEP = 0.25;
// Interlineados y separaciones del original (a 10,5 pt; se escalan con la letra)
const PARAGRAPH = { lineHeight: 15, gap: 6 };
const ITEM_LINE = 14.5;
const SIGNATURE = { before: 20, lineHeight: 22.1, gap: 5.1 };
// Ancho del espacio en blanco de un dato sin completar dentro de un renglón y de las líneas de la firma
const BLANK_WIDTH = 120;
const SIGNATURE_FIELD = 151.8;
const DATE_SEGMENT = 23.4;

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

// `comunicado`: uno de data/comunicado.js. `datos`: valores de sus campos. `opciones`: interruptores de los ítems
// opcionales ({ [id]: false } para omitir uno; por defecto, todos incluidos).
// `icono` (opcional): { data } con el PNG del eje en dataURL (public/icons/ejes). Sin icono se dibuja el círculo del eje.
export function createComunicadoPdf(comunicado, datos = {}, { icono = null, opciones = opcionesIniciales(comunicado) } = {}) {
  const valores = Object.fromEntries(Object.keys(comunicado.campos).map((campo) => [campo, valorCampo(comunicado, campo, datos)]));
  const { pdf } = comunicado;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const headerBottom = HEADER_TOP + pdf.alto;

  const setFill = (hex) => doc.setFillColor(...hexToRgb(hex));
  const setText = (hex) => doc.setTextColor(...hexToRgb(hex));
  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  const measure = (text, style, size) => {
    setFont(style, size);
    return doc.getTextWidth(text);
  };

  function drawStripe() {
    const width = WIDTH / STRIPE_COLORS.length;
    STRIPE_COLORS.forEach((color, index) => {
      setFill(color);
      doc.rect(X0 + index * width, 30, width + 0.3, 10, "F");
    });
  }

  function drawLetterhead() {
    const panel = 100;
    const iconSize = 52.5;
    setFill(pdf.panel);
    doc.rect(X0, HEADER_TOP, panel, pdf.alto, "F");
    setFill(pdf.color);
    doc.rect(X0 + panel, HEADER_TOP, WIDTH - panel, pdf.alto, "F");

    const iconTop = HEADER_TOP + (pdf.alto - iconSize) / 2;
    let iconDrawn = false;
    if (icono?.data) {
      try {
        doc.addImage(icono.data, "PNG", X0 + (panel - iconSize) / 2, iconTop, iconSize, iconSize);
        iconDrawn = true;
      } catch {}
    }
    if (!iconDrawn) {
      setFill(pdf.color);
      doc.circle(X0 + panel / 2, iconTop + iconSize / 2, iconSize / 2, "F");
    }

    const textX = X0 + panel + 15.1;
    const textWidth = X1 - textX - 14;
    setText(pdf.textColor);
    setFont("bold", 8.5);
    doc.splitTextToSize(pdf.kicker, textWidth).slice(0, 2).forEach((line, index) => doc.text(line, textX, 70.1 + index * 9.8));
    setFont("bold", pdf.tituloSize);
    doc.text(pdf.titulo, textX, 84.5 + pdf.tituloSize * 0.905);
    setFont("italic", 10.5);
    doc.text(pdf.subtitulo, textX, headerBottom - 9.3, { maxWidth: textWidth });
  }

  /* ------------------------------------------------------------- Texto justificado ------------------------------------------------------------- */

  // Piezas de un texto: palabras con su estilo y color, y espacios en blanco de los datos sin completar.
  // La puntuación pegada a un dato (ej.: "{{fecha}},") queda junto al dato o al final de su espacio en blanco.
  function pieces(texto, { style = "normal", color = TEXT } = {}) {
    const list = [];
    splitCampos(texto).forEach((tramo) => {
      if (tramo.campo) {
        const value = valores[tramo.campo];
        if (!value) list.push({ blank: true, blankWidth: comunicado.campos[tramo.campo]?.anchoBlanco ?? BLANK_WIDTH });
        else value.split(" ").forEach((word) => list.push({ text: word, style: "normal", color: TEXT }));
        return;
      }
      const words = clean(tramo.texto).split(" ").filter(Boolean);
      const previous = list[list.length - 1];
      if (words.length && previous && !/^\s/.test(tramo.texto)) {
        const glued = words.shift();
        if (previous.blank) previous.tail = { text: glued, style, color };
        else previous.text += glued;
      }
      words.forEach((word) => list.push({ text: word, style, color }));
    });
    return list;
  }

  // Ancho de una pieza: palabra, o espacio en blanco más la puntuación pegada
  const pieceWidth = (piece, width, size) =>
    piece.blank
      ? Math.min(piece.blankWidth, width) + (piece.tail ? measure(piece.tail.text, piece.tail.style, size) : 0)
      : measure(piece.text, piece.style, size);

  // Reparte las piezas en renglones del ancho dado. Una palabra más ancha que el renglón se corta por caracteres.
  function layoutLines(list, width, size) {
    const space = measure(" ", "normal", size);
    const lines = [[]];
    let cursor = 0;
    const expanded = list.flatMap((piece) => {
      if (piece.blank || measure(piece.text, piece.style, size) <= width) return [piece];
      const parts = [];
      let chunk = "";
      for (const char of piece.text) {
        if (chunk && measure(chunk + char, piece.style, size) > width) {
          parts.push({ ...piece, text: chunk });
          chunk = "";
        }
        chunk += char;
      }
      if (chunk) parts.push({ ...piece, text: chunk });
      return parts;
    });
    expanded.forEach((piece) => {
      const current = lines[lines.length - 1];
      const start = current.length ? cursor + space : 0;
      const itemWidth = pieceWidth(piece, width, size);
      if (current.length && start + itemWidth > width) {
        lines.push([{ ...piece, width: itemWidth }]);
        cursor = itemWidth;
        return;
      }
      current.push({ ...piece, width: itemWidth });
      cursor = start + itemWidth;
    });
    return lines.filter((line) => line.length);
  }

  // Dibuja un renglón; si `justify`, reparte el sobrante entre los espacios (el último renglón va alineado a la izquierda)
  function drawLine(line, x, width, baseline, size, justify) {
    const space = measure(" ", "normal", size);
    const natural = line.reduce((sum, piece) => sum + piece.width, 0) + space * (line.length - 1);
    const extra = justify && line.length > 1 ? (width - natural) / (line.length - 1) : 0;
    let cursor = x;
    line.forEach((piece) => {
      if (!piece.blank) {
        setFont(piece.style, size);
        setText(piece.color);
        doc.text(piece.text, cursor, baseline);
      } else if (piece.tail) {
        const tailWidth = measure(piece.tail.text, piece.tail.style, size);
        setText(piece.tail.color);
        doc.text(piece.tail.text, cursor + piece.width - tailWidth, baseline);
      }
      cursor += piece.width + space + extra;
    });
  }

  function fieldLine(x1, x2, baseline) {
    doc.setDrawColor(...hexToRgb(FIELD_LINE));
    doc.setLineWidth(0.6);
    doc.line(x1, baseline + 1.8, x2, baseline + 1.8);
  }

  /* ------------------------------------------------------------------ Bloques ------------------------------------------------------------------ */

  // Renglones del cuerpo para un tamaño de letra: { advance (desde la línea base anterior), lineHeight, draw(baseline) }.
  // Cada bloque deja `gap` después de su último renglón.
  function bodyRows(size) {
    const k = size / BODY_SIZE;
    const rows = [];
    let pending = 0;
    const push = (lineHeight, draw) => {
      rows.push({ advance: rows.length ? pending : 0, lineHeight: lineHeight * k, draw });
      pending = lineHeight * k;
    };
    const endBlock = (gap) => {
      pending += gap * k;
    };
    const textLines = (lines, x, width, lineHeight, justify = true) =>
      lines.forEach((line, index) => push(lineHeight, (baseline) => drawLine(line, x, width, baseline, size, justify && index < lines.length - 1)));

    comunicado.bloques.forEach((bloque) => {
      if (bloque.tipo === "parrafo") {
        const style = bloque.negrita ? { style: "bold", color: NAVY } : {};
        textLines(layoutLines(pieces(bloque.texto, style), WIDTH, size), X0, WIDTH, PARAGRAPH.lineHeight);
        endBlock(PARAGRAPH.gap);
        return;
      }

      if (bloque.tipo === "lista") {
        const items = itemsIncluidos(bloque, opciones);
        items.forEach((item, itemIndex) => {
          const lines = layoutLines(
            [...(item.titulo ? pieces(item.titulo, { style: "bold", color: NAVY }) : []), ...pieces(item.texto)],
            WIDTH - ITEM_INDENT,
            size
          );
          lines.forEach((line, index) =>
            push(ITEM_LINE, (baseline) => {
              // Viñeta discreta en el color del comunicado, solo en el primer renglón del ítem
              if (index === 0 && bloque.vinieta) {
                setFont("bold", size);
                setText(bloque.vinieta);
                doc.text("•", X0 + BULLET_X, baseline);
              }
              drawLine(line, X0 + ITEM_INDENT, WIDTH - ITEM_INDENT, baseline, size, index < lines.length - 1);
            })
          );
          // Entre ítems, la separación de la lista; después del último, la de los párrafos
          endBlock(itemIndex < items.length - 1 ? bloque.espacio : PARAGRAPH.gap);
        });
        return;
      }

      if (bloque.tipo === "firma") {
        pending += SIGNATURE.before * k;
        bloque.filas.forEach((fila) => {
          // Los campos de la fila van uno al lado del otro; si no entran, pasan al renglón siguiente
          const gap = measure("   ", "normal", size);
          const placed = [[]];
          let cursor = 0;
          fila.forEach((campo) => {
            const labelWidth = measure(`${campo.label} `, "bold", size);
            const value = campo.campo ? valores[campo.campo] : "";
            const isDate = comunicado.campos[campo.campo]?.tipo === "fecha";
            const emptyDate = isDate && !value;
            const slash = measure(" / ", "normal", size);
            const lineWidth = emptyDate
              ? DATE_SEGMENT * 3 * k + slash * 2
              : Math.min(Math.max(SIGNATURE_FIELD * k, value ? measure(value, "normal", size) + 4 : 0), WIDTH - labelWidth);
            const width = labelWidth + lineWidth;
            const current = placed[placed.length - 1];
            const start = current.length ? cursor + gap : 0;
            if (current.length && start + width > WIDTH) {
              placed.push([{ campo, x: 0, labelWidth, lineWidth, value, emptyDate, slash }]);
              cursor = width;
              return;
            }
            current.push({ campo, x: start, labelWidth, lineWidth, value, emptyDate, slash });
            cursor = start + width;
          });
          placed.forEach((renglon) =>
            push(SIGNATURE.lineHeight, (baseline) => {
              renglon.forEach(({ campo, x, labelWidth, lineWidth, value, emptyDate, slash }) => {
                const left = X0 + x;
                setFont("bold", size);
                setText(NAVY);
                doc.text(campo.label, left, baseline);
                const lineStart = left + labelWidth;
                if (emptyDate) {
                  // "__ / __ / __" para completar a mano
                  const segment = DATE_SEGMENT * k;
                  setFont("normal", size);
                  setText(FIELD_LINE);
                  [0, 1, 2].forEach((index) => {
                    const segmentStart = lineStart + index * (segment + slash);
                    fieldLine(segmentStart, segmentStart + segment, baseline);
                    if (index < 2) doc.text(" / ", segmentStart + segment, baseline);
                  });
                  return;
                }
                fieldLine(lineStart, lineStart + lineWidth, baseline);
                if (value) {
                  setFont("normal", size);
                  setText(TEXT);
                  let text = value;
                  while (text.length > 1 && doc.getTextWidth(text) > lineWidth - 2) text = text.slice(0, -1);
                  doc.text(text === value ? value : `${text.slice(0, -1)}…`, lineStart + 2, baseline);
                }
              });
            })
          );
        });
        // Después de la firma: 27,2 pt hasta el párrafo siguiente (22,1 del renglón + 5,1)
        endBlock(SIGNATURE.gap);
        return;
      }

      if (bloque.tipo === "cierre") {
        // Líneas sin justificar; la separación previa se suma a la de los párrafos
        pending += bloque.espacioAntes * k;
        bloque.lineas.forEach((linea) => {
          const style = linea.negrita ? { style: "bold", color: NAVY } : {};
          layoutLines(pieces(linea.texto, style), WIDTH, size).forEach((line) =>
            push(bloque.interlineado, (baseline) => drawLine(line, X0, WIDTH, baseline, size, false))
          );
        });
        endBlock(PARAGRAPH.gap);
      }
    });
    return rows;
  }

  /* ---------------------------------------------------------------- Documento ---------------------------------------------------------------- */

  // Título (opcional) centrado con línea inferior del color del eje; el saludo va debajo
  const saludoBaseline = comunicado.titulo ? headerBottom + 76.8 : headerBottom + 40;
  const bodyStart = saludoBaseline + PARAGRAPH.lineHeight + PARAGRAPH.gap;
  const lastBaseline = (rows) => bodyStart + rows.reduce((sum, row) => sum + row.advance, 0);

  // Se achica la letra del cuerpo hasta que entre en la hoja
  let size = BODY_SIZE;
  while (size > MIN_BODY_SIZE && lastBaseline(bodyRows(size)) > CONTENT_BOTTOM) size -= SIZE_STEP;

  doc.setProperties({ title: `${pdf.titulo} · ${pdf.subtitulo}` });
  drawStripe();
  drawLetterhead();

  if (comunicado.titulo) {
    setFont("bold", 15);
    setText(NAVY);
    doc.text(comunicado.titulo, pageWidth / 2, headerBottom + 41.2, { align: "center" });
    doc.setDrawColor(...hexToRgb(pdf.color));
    doc.setLineWidth(1.5);
    doc.line(X0, headerBottom + 51, X1, headerBottom + 51);
  }

  setFont("bold", size);
  setText(TEXT);
  doc.text(comunicado.saludo, X0, saludoBaseline);

  // Cada renglón se dibuja en su línea base; si no entra en la hoja, sigue en una nueva
  let y = bodyStart;
  bodyRows(size).forEach((row, index) => {
    if (index) y += row.advance;
    if (y - size > CONTENT_BOTTOM - row.lineHeight) {
      doc.addPage();
      drawStripe();
      y = NEXT_PAGE_TOP;
    }
    row.draw(y);
  });

  // Pie de todas las páginas
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    setFont("normal", 7);
    setText(MUTED);
    doc.text(pdf.pie, pageWidth / 2, FOOTER_BASELINE, { align: "center" });
  }
  return doc;
}
