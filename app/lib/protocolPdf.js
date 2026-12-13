import { jsPDF } from "jspdf";
import { getEjeTheme } from "../components/protocolos/ejeTheme";

// Hoja de ruta del protocolo con el estilo del Anexo 1: el PDF (jsPDF) y la versión imprimible (HTML)
// comparten medidas y colores para verse iguales.

// Estilo compartido con el Anexo I (lib/actaPdf.js)
export const NAVY = "#272B5A";
const LILAC = "#B4ADD6";
const LINE_SOFT = "#DCE1EC";
export const LINE_FIELD = "#9AA0C0";
const MUTED_TEXT = "#4A5168";
const LINE_IDLE = "#C9D0E0";
const NOTE_BG = "#EEF1F8";
const NOTE_BAR = "#FFCD37";
const HIGHLIGHT = "#FFF1C2";
const DONE_BG = "#DDF1E5";
const DONE_TEXT = "#17603A";
export const WHITE = "#FFFFFF";

const STRIPE_COLORS = ["#BC4849", "#A6C95A", "#6A984D", "#396741", "#2E55A3", "#3868AB", "#68A3D9", "#A1D9F4", "#524495", "#6767AD", "#B4ADD6"];
const STRIPE_X = [-4.6, 50.5, 106.0, 161.3, 216.8, 272.8, 327.4, 383.8, 439.2, 494.6, 550.0];
const STRIPE_W = 51.3;
const STRIPE_H = 24.8;
const STRIPE_OUT = 2.4;
const STRIPE_RADIUS = 9;

export const MARGIN_X = 51;
export const PAGE_TOP = 60;
export const PAGE_BOTTOM = 770;
const FOOTER_LINE_Y = 789;
const FOOTER_TEXT_Y = 802;
// Interlineado del pie cuando lleva dos líneas (Anexo I)
const FOOTER_LINE_GAP = 11;
const STEP_INDENT = 30;
const CHECKBOX = 14;
const LOGO_HEIGHT = 24;
const MAX_SEGMENTS = 14;

const KICKER = "Hoja de ruta del protocolo de actuación";
const SUBTITLE = "Para ser completada por la institución o el profesional que interviene.";
const FOOTER_TEXT = "Protocolo de Actuación ante situaciones emergentes en el ámbito escolar · DGE Mendoza";
const CLOSING_NOTE =
  "Recordá: cada activación debe quedar debidamente registrada en el sistema de Gestión Educativa Integral (GEI) dentro de un plazo máximo de 48 horas hábiles.";
const CLOSING_HIGHLIGHT = "48 horas hábiles.";
const SIGNATURE_LABELS = ["Firma del profesional que interviene", "Aclaración"];
// Firma manuscrita (opcional) sobre la línea "Firma del profesional que interviene"
const SIGNATURE_MAX_WIDTH = 160;
const SIGNATURE_MAX_HEIGHT = 60;
const SIGNATURE_LINE_OFFSET = 52;
// Tope de ampliación: 1 px de la imagen = 0,75 pt (tamaño real de pantalla a densidad 1)
const SIGNATURE_MAX_UPSCALE = 0.75;
// Aclaración sobre la línea "Aclaración": nombre (10 pt) y, si hay, cargo (9 pt) en una segunda línea
const CLARIFICATION_NAME = { size: 10, lineHeight: 13 };
const CLARIFICATION_ROLE = { size: 9, lineHeight: 12 };
const SIGNATURE_INSET = 4;

// Solo se acepta un PNG en dataURL (lo que genera el campo de firma)
export function sanitizeSignature(value) {
  return typeof value === "string" && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value) ? value : null;
}

export function normalizeInlineText(text) {
  return String(text || "")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

export function formatDate(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatTime(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

// "aaaa-mm-dd" (input date) → "dd/mm/aaaa"
export function formatIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

export function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [0, 2, 4].map((offset) => Number.parseInt(clean.slice(offset, offset + 2), 16));
}

// Franja de 11 colores del borde superior
export function drawPdfStripe(doc) {
  STRIPE_X.forEach((x, index) => {
    doc.setFillColor(...hexToRgb(STRIPE_COLORS[index]));
    // Las esquinas superiores quedan fuera de la hoja: solo se ven las inferiores redondeadas
    doc.roundedRect(x, -STRIPE_OUT - 12, STRIPE_W, STRIPE_H + 12, STRIPE_RADIUS, STRIPE_RADIUS, "F");
  });
}

// Pie de todas las páginas: texto del protocolo y "Página X de Y".
// `drawFirstLine(page, pages, baseline)` (opcional): dibuja una primera línea propia y el texto del protocolo
// pasa a la línea siguiente, sin el "Página X de Y" de la derecha (lo incluye esa primera línea).
export function drawPdfFooters(doc, { drawFirstLine } = {}) {
  const right = doc.internal.pageSize.getWidth() - MARGIN_X;
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...hexToRgb(LINE_SOFT));
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, FOOTER_LINE_Y, right, FOOTER_LINE_Y);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(...hexToRgb(NAVY));
    if (drawFirstLine) {
      drawFirstLine(page, pages, FOOTER_TEXT_Y);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.setTextColor(...hexToRgb(NAVY));
      doc.text(FOOTER_TEXT, MARGIN_X, FOOTER_TEXT_Y + FOOTER_LINE_GAP);
      continue;
    }
    doc.text(FOOTER_TEXT, MARGIN_X, FOOTER_TEXT_Y);
    doc.text(`Página ${page} de ${pages}`, right, FOOTER_TEXT_Y, { align: "right" });
  }
}

function labelTextColor(theme) {
  return theme.on.toLowerCase() === "#ffffff" ? WHITE : NAVY;
}

// Datos comunes a PDF e impresión: avance, paso siguiente y textos del encabezado
function prepareDocument({ blocks, ejeNumero, ejeNombre, titulo, fields, signature }) {
  const steps = blocks.filter((block) => block.type === "step");
  const total = steps.length;
  const completed = steps.filter((block) => block.completed).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const nextStep = completed < total ? steps.find((block) => !block.completed) : null;
  const theme = getEjeTheme(ejeNumero);
  const generatedAt = new Date();

  return {
    blocks,
    theme,
    total,
    completed,
    percent,
    nextStep,
    ejeLabel: ejeNumero ? `Eje ${ejeNumero}${ejeNombre ? ` · ${ejeNombre}` : ""}`.toUpperCase() : "",
    titulo: normalizeInlineText(titulo) || "Protocolo de actuación",
    generatedLabel: `Generado el ${formatDate(generatedAt)} a las ${formatTime(generatedAt)}`,
    progressLabel: `${completed} de ${total} pasos completados · ${percent}%`,
    fields: {
      escuela: normalizeInlineText(fields?.escuela),
      fecha: formatIsoDate(fields?.fecha),
      hora: /^\d{2}:\d{2}/.test(String(fields?.hora || "")) ? String(fields.hora).slice(0, 5) : "",
      profesional: normalizeInlineText(fields?.profesional),
      cargo: normalizeInlineText(fields?.cargo),
    },
    signature: sanitizeSignature(signature),
  };
}

// Secciones extra de un paso (nota, condición, criterios, archivos), en el orden en que se muestran
function getStepSections(block) {
  const sections = [];
  if (block.note) sections.push({ title: "Nota", text: block.note });
  if (block.condition) sections.push({ title: block.condition.title, items: block.condition.actions || [] });
  if (block.criteria?.length) {
    sections.push({
      title: "Criterios especiales",
      items: block.criteria.map((criterion) => (criterion.description ? `${criterion.title}: ${criterion.description}` : criterion.title)),
    });
  }
  if (block.files?.length) sections.push({ title: "Archivos descargables", items: block.files });
  return sections;
}

/* ------------------------------------------------------------------ PDF ------------------------------------------------------------------ */

export function createProtocolPdf(options) {
  const data = prepareDocument(options);
  const { logo } = options;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - MARGIN_X * 2;
  const right = pageWidth - MARGIN_X;
  const textX = MARGIN_X + STEP_INDENT;
  const textWidth = right - textX;

  let y = PAGE_TOP;

  const setFill = (hex) => doc.setFillColor(...hexToRgb(hex));
  const setDraw = (hex) => doc.setDrawColor(...hexToRgb(hex));
  const setText = (hex) => doc.setTextColor(...hexToRgb(hex));
  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };

  // Recorta con "…" para no pasar el ancho de la línea
  function fitText(text, maxWidth) {
    if (!text || doc.getTextWidth(text) <= maxWidth) return text;
    let cut = text;
    while (cut.length > 1 && doc.getTextWidth(`${cut}…`) > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  function newPage() {
    doc.addPage();
    drawPdfStripe(doc);
    y = PAGE_TOP;
  }

  // Fila de texto: cada fila sabe su alto y se dibuja desde su borde superior
  function textRows(text, { style = "normal", size = 11, lineHeight = 15.5, x = MARGIN_X, width = contentWidth, color = NAVY }) {
    const clean = normalizeInlineText(text);
    if (!clean) return [];
    setFont(style, size);
    return doc.splitTextToSize(clean, width).map((line) => ({
      height: lineHeight,
      draw: (top) => {
        setFont(style, size);
        setText(color);
        doc.text(line, x, top + (lineHeight - size) / 2 + size * 0.8);
      },
    }));
  }

  function spacer(height) {
    return { height, spacer: true, draw: () => {} };
  }

  function bulletRows(items) {
    const rows = [];
    items.forEach((item) => {
      const lines = textRows(item, { style: "italic", size: 10.5, lineHeight: 15, x: textX + 16, width: textWidth - 16 });
      lines.forEach((line, index) => {
        if (index === 0) {
          const drawLine = line.draw;
          line.draw = (top) => {
            setFill(data.theme.color);
            setDraw(NAVY);
            doc.setLineWidth(0.6);
            doc.rect(textX + 3, top + 5.4, 4.2, 4.2, "FD");
            drawLine(top);
          };
        }
        rows.push(line);
      });
    });
    return rows;
  }

  function labelRow(text, x = textX) {
    return {
      height: 12,
      draw: (top) => {
        setFont("bolditalic", 8);
        setText(NAVY);
        doc.text(text.toUpperCase(), x, top + 9);
      },
    };
  }

  function sectionTitleRows(text, x = textX) {
    return textRows(text, { style: "bolditalic", size: 11.5, lineHeight: 16, x, width: right - x });
  }

  function drawPill(text, background, color, top) {
    setFont("bold", 7.5);
    doc.setCharSpace(0.4);
    const label = text.toUpperCase();
    const width = doc.getTextWidth(label) + label.length * 0.4 + 14;
    setFill(background);
    doc.roundedRect(right - width, top, width, 13, 2, 2, "F");
    setText(color);
    doc.text(label, right - width + 7, top + 9.2);
    doc.setCharSpace(0);
  }

  function drawCheckbox(top, done) {
    doc.setLineWidth(0.8);
    setDraw(NAVY);
    setFill(done ? NAVY : LILAC);
    doc.roundedRect(MARGIN_X, top, CHECKBOX, CHECKBOX, 3, 3, "FD");
    if (done) {
      setDraw(WHITE);
      doc.setLineWidth(1.6);
      doc.setLineCap("round");
      doc.setLineJoin("round");
      doc.lines([[2.8, 2.8], [5.2, -6]], MARGIN_X + 3.4, top + 7.2, [1, 1], "S", false);
      doc.setLineCap("butt");
      doc.setLineJoin("miter");
    }
  }

  // Posiciones de las casillas para unirlas con la línea vertical al final
  const checkboxes = [];
  let chainId = 0;

  function stepRows(block) {
    const done = Boolean(block.completed);
    const isNext = block === data.nextStep;
    const rows = [
      {
        height: 18,
        draw: (top) => {
          const boxTop = top + 1;
          drawCheckbox(boxTop, done);
          checkboxes.push({ page: doc.getCurrentPageInfo().pageNumber, top: boxTop, done, chain: chainId });
          setFont("bolditalic", 11.5);
          setText(NAVY);
          doc.text(normalizeInlineText(block.stepLabel || "Paso"), textX, top + 12.5);
          if (done) drawPill("Completado", DONE_BG, DONE_TEXT, top + 2);
          else if (isNext) drawPill("Siguiente", NAVY, WHITE, top + 2);
        },
      },
    ];

    if (block.description) rows.push(...textRows(block.description, { x: textX, width: textWidth }));

    if (block.actions?.length) {
      rows.push(spacer(6), labelRow("Acciones"), spacer(1), ...bulletRows(block.actions));
    }

    getStepSections(block).forEach((section) => {
      rows.push(spacer(8), ...sectionTitleRows(section.title));
      if (section.text) rows.push(...textRows(section.text, { x: textX, width: textWidth }));
      if (section.items?.length) rows.push(spacer(1), ...bulletRows(section.items));
    });

    return rows;
  }

  const rowsHeight = (rows) => rows.reduce((sum, row) => sum + row.height, 0);

  function drawRows(rows) {
    rows.forEach((row) => {
      row.draw(y);
      y += row.height;
    });
  }

  // Un paso no se parte entre páginas salvo que no entre en una página entera; en ese caso deja
  // al menos el título y 2 líneas antes del corte y 2 líneas después (viudas).
  function placeKeepTogether(rows, minFirst) {
    const available = PAGE_BOTTOM - y;
    const total = rowsHeight(rows);
    if (total <= available) {
      drawRows(rows);
      return;
    }
    if (total <= PAGE_BOTTOM - PAGE_TOP) {
      newPage();
      // El espacio previo no tiene sentido al principio de una página
      drawRows(rows.slice(rows.findIndex((row) => !row.spacer)));
      return;
    }

    let pending = rows;
    let first = true;
    while (pending.length) {
      let fit = 0;
      let used = 0;
      while (fit < pending.length && used + pending[fit].height <= PAGE_BOTTOM - y) {
        used += pending[fit].height;
        fit += 1;
      }
      if (fit === pending.length) {
        drawRows(pending);
        return;
      }
      const remaining = pending.length - fit;
      if (remaining < 2) fit = Math.max(1, pending.length - 2);
      if (fit < (first ? minFirst : 2) && y > PAGE_TOP) {
        newPage();
        continue;
      }
      drawRows(pending.slice(0, Math.max(fit, 1)));
      pending = pending.slice(Math.max(fit, 1));
      while (pending.length && pending[0].spacer) pending = pending.slice(1);
      newPage();
      first = false;
    }
  }

  function drawHeader() {
    drawPdfStripe(doc);

    if (logo?.data) {
      try {
        const width = logo.width && logo.height ? (LOGO_HEIGHT * logo.width) / logo.height : LOGO_HEIGHT * 5;
        doc.addImage(logo.data, "PNG", MARGIN_X, 52, width, LOGO_HEIGHT);
      } catch {}
    }
    setFont("italic", 8.5);
    setText(NAVY);
    doc.text(data.generatedLabel, right, 62, { align: "right" });
    y = 91;

    if (data.ejeLabel) {
      setFont("bold", 8.5);
      doc.setCharSpace(0.5);
      const width = doc.getTextWidth(data.ejeLabel) + data.ejeLabel.length * 0.5 + 18;
      setFill(data.theme.color);
      doc.roundedRect(MARGIN_X, y, Math.min(width, contentWidth), 18, 4, 4, "F");
      setText(labelTextColor(data.theme));
      doc.text(fitText(data.ejeLabel, contentWidth - 18), MARGIN_X + 9, y + 12.2);
      doc.setCharSpace(0);
      y += 38;
    }

    setFont("bolditalic", 9.5);
    setText(NAVY);
    doc.text(KICKER.toUpperCase(), MARGIN_X, y);
    y += 17;

    setFont("bold", 15.5);
    doc.splitTextToSize(data.titulo, contentWidth).forEach((line) => {
      doc.text(line, MARGIN_X, y);
      y += 20;
    });

    y += 6;
    setFont("italic", 10.5);
    doc.text(SUBTITLE, MARGIN_X, y);
    y += 26;

    const drawField = (label, value, x, width) => {
      setFont("bolditalic", 8);
      setText(NAVY);
      doc.text(label.toUpperCase(), x, y);
      if (value) {
        setFont("normal", 11);
        doc.text(fitText(value, width), x, y + 11);
      }
      setDraw(LINE_FIELD);
      doc.setLineWidth(0.7);
      doc.line(x, y + 16, x + width, y + 16);
    };

    drawField("Escuela", data.fields.escuela, MARGIN_X, contentWidth);
    y += 39;
    drawField("Fecha", data.fields.fecha, MARGIN_X, 110);
    drawField("Hora", data.fields.hora, MARGIN_X + 126, 70);
    drawField("Profesional que interviene", data.fields.profesional, MARGIN_X + 212, contentWidth - 212);
    y += 50;

    setFont("bolditalic", 9.5);
    setText(NAVY);
    doc.text("AVANCE DEL PROTOCOLO", MARGIN_X, y);
    setFont("bold", 9.5);
    doc.text(data.progressLabel, right, y, { align: "right" });
    y += 12;
    drawProgressBar(y);
    y += 26;
  }

  function drawProgressBar(top) {
    const height = 5;
    doc.setLineWidth(0.6);
    setDraw(NAVY);
    if (!data.total) return;
    if (data.total > MAX_SEGMENTS) {
      setFill(LINE_SOFT);
      doc.roundedRect(MARGIN_X, top, contentWidth, height, 2.5, 2.5, "F");
      if (data.completed) {
        setFill(data.theme.color);
        doc.roundedRect(MARGIN_X, top, Math.max(height, (contentWidth * data.completed) / data.total), height, 2.5, 2.5, "FD");
      }
      return;
    }
    const gap = 4;
    const segment = (contentWidth - gap * (data.total - 1)) / data.total;
    for (let index = 0; index < data.total; index += 1) {
      const done = index < data.completed;
      setFill(done ? data.theme.color : LINE_SOFT);
      doc.roundedRect(MARGIN_X + index * (segment + gap), top, segment, height, 2.5, 2.5, done ? "FD" : "F");
    }
  }

  function signatureImageSize() {
    if (!data.signature) return null;
    try {
      const { width, height } = doc.getImageProperties(data.signature);
      if (!width || !height) return null;
      // Se achica para entrar en el recuadro; una firma muy chica no se agranda (quedaría pixelada y gruesa)
      const scale = Math.min(SIGNATURE_MAX_WIDTH / width, SIGNATURE_MAX_HEIGHT / height, SIGNATURE_MAX_UPSCALE);
      return { width: width * scale, height: height * scale };
    } catch {
      return null;
    }
  }

  // Aclaración automática: nombre del profesional y, si hay, su cargo. Sin nombre no se imprime nada.
  function clarificationLines(maxWidth) {
    const { profesional, cargo } = data.fields;
    if (!profesional) return null;
    const rows = [];
    const addLines = (text, style, color) => {
      setFont("normal", style.size);
      doc.splitTextToSize(text, maxWidth).forEach((line) => rows.push({ text: line, size: style.size, lineHeight: style.lineHeight, color }));
    };
    addLines(profesional, CLARIFICATION_NAME, NAVY);
    if (cargo) addLines(cargo, CLARIFICATION_ROLE, MUTED_TEXT);
    // Alto desde la base de la última línea hasta el tope de la primera (entre bases: interlineado de la de abajo)
    const height = rows.slice(1).reduce((sum, row) => sum + row.lineHeight, 0) + rows[0].size;
    return { rows, height };
  }

  function closingRows() {
    setFont("bolditalic", 10.5);
    const lines = doc.splitTextToSize(CLOSING_NOTE, contentWidth - 40);
    const padding = 15;
    const noteHeight = lines.length * 15 + padding * 2 - 4;

    const note = {
      height: noteHeight,
      draw: (top) => {
        setFill(NOTE_BAR);
        doc.roundedRect(MARGIN_X, top, 12, noteHeight, 3, 3, "F");
        setFill(NOTE_BG);
        doc.roundedRect(MARGIN_X + 4, top, contentWidth - 4, noteHeight, 5, 5, "F");
        doc.rect(MARGIN_X + 4, top, 6, noteHeight, "F");

        setFont("bolditalic", 10.5);
        let cursor = 0;
        lines.forEach((line, index) => {
          const baseline = top + padding + 8 + index * 15;
          const start = CLOSING_NOTE.indexOf(line, cursor);
          const lineStart = start >= 0 ? start : cursor;
          cursor = lineStart + line.length;
          const phraseStart = CLOSING_NOTE.indexOf(CLOSING_HIGHLIGHT);
          const from = Math.max(phraseStart, lineStart) - lineStart;
          const to = Math.min(phraseStart + CLOSING_HIGHLIGHT.length, cursor) - lineStart;
          if (phraseStart >= 0 && to > from) {
            const x0 = MARGIN_X + 20 + doc.getTextWidth(line.slice(0, from));
            const x1 = MARGIN_X + 20 + doc.getTextWidth(line.slice(0, to));
            setFill(HIGHLIGHT);
            doc.rect(x0 - 1, baseline - 9.5, x1 - x0 + 2, 13, "F");
          }
          setText(NAVY);
          doc.text(line, MARGIN_X + 20, baseline);
        });
      },
    };

    // Con firma, la imagen va sobre la primera línea (proporción respetada, máx. 160 × 60 pt); con aclaración,
    // el nombre (y el cargo) van sobre la segunda, a la misma altura base. La fila crece lo necesario para no
    // tocar la nota de arriba. Sin firma ni nombre: mismas medidas de siempre.
    const gap = 30;
    const columnWidth = (contentWidth - gap) / 2;
    const image = signatureImageSize();
    const clarification = clarificationLines(columnWidth - SIGNATURE_INSET);
    const lineOffset = Math.max(
      SIGNATURE_LINE_OFFSET,
      image ? image.height + 7 : 0,
      clarification ? clarification.height + 7 : 0
    );
    const signature = {
      height: lineOffset + 18,
      draw: (top) => {
        const width = columnWidth;
        SIGNATURE_LABELS.forEach((label, index) => {
          const x = MARGIN_X + index * (width + gap);
          setDraw(LINE_FIELD);
          doc.setLineWidth(0.7);
          doc.line(x, top + lineOffset, x + width, top + lineOffset);
          setFont("italic", 9);
          setText(NAVY);
          doc.text(label, x, top + lineOffset + 14);
        });
        if (image) {
          try {
            doc.addImage(data.signature, "PNG", MARGIN_X + SIGNATURE_INSET, top + lineOffset - 3 - image.height, image.width, image.height);
          } catch {}
        }
        if (clarification) {
          // Se dibuja de abajo hacia arriba: la última línea apoya sobre la línea "Aclaración"
          const x = MARGIN_X + width + gap + SIGNATURE_INSET;
          let baseline = top + lineOffset - 4;
          [...clarification.rows].reverse().forEach((row) => {
            setFont("normal", row.size);
            setText(row.color);
            doc.text(row.text, x, baseline);
            baseline -= row.lineHeight;
          });
        }
      },
    };

    return [spacer(20), note, signature];
  }

  function drawConnectors() {
    for (let index = 1; index < checkboxes.length; index += 1) {
      const previous = checkboxes[index - 1];
      const current = checkboxes[index];
      // Solo entre casillas consecutivas de la misma página y del mismo tramo (sin encabezado en medio)
      if (previous.page !== current.page || previous.chain !== current.chain) continue;
      doc.setPage(current.page);
      setDraw(previous.done && current.done ? data.theme.color : LINE_IDLE);
      doc.setLineWidth(1.6);
      const x = MARGIN_X + CHECKBOX / 2;
      doc.line(x, previous.top + CHECKBOX + 1, x, current.top - 1);
    }
  }

  doc.setProperties({ title: data.titulo });
  drawHeader();

  let pendingHeading = [];
  let firstStepPlaced = false;

  for (const block of data.blocks) {
    if (block.type === "heading") {
      // El encabezado de condición/categoría viaja con el paso siguiente y corta la línea entre casillas
      chainId += 1;
      pendingHeading.push(spacer(pendingHeading.length ? 4 : 10), ...sectionTitleRows(block.text), spacer(6));
      continue;
    }

    if (block.type === "step") {
      const rows = [...pendingHeading, ...(firstStepPlaced && !pendingHeading.length ? [spacer(16)] : []), ...stepRows(block)];
      const headingCount = pendingHeading.length;
      pendingHeading = [];
      if (y === PAGE_TOP) while (rows.length && rows[0].spacer) rows.shift();
      placeKeepTogether(rows, headingCount + 3);
      firstStepPlaced = true;
      continue;
    }

    if (pendingHeading.length) {
      placeKeepTogether(pendingHeading, pendingHeading.length);
      pendingHeading = [];
    }

    if (block.type === "paragraph") {
      const style = block.fontStyle === "bold" ? "bolditalic" : "italic";
      placeKeepTogether([...textRows(block.text, { style, size: 10.5, lineHeight: 15 }), spacer(8)], 2);
      continue;
    }

    if (block.type === "list") {
      placeKeepTogether(bulletRows(block.items || []), 2);
    }
    // "spacer": el espaciado lo maneja el propio diseño
  }

  if (pendingHeading.length) placeKeepTogether(pendingHeading, pendingHeading.length);
  placeKeepTogether(closingRows(), 3);

  drawConnectors();
  drawPdfFooters(doc);
  return doc;
}

/* --------------------------------------------------------------- Impresión --------------------------------------------------------------- */

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const CHECK_SVG =
  '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M3.4 7.2l2.8 2.8 5.2-6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function bulletListHtml(items) {
  if (!items?.length) return "";
  return `<ul class="bullets">${items.map((item) => `<li>${escapeHtml(normalizeInlineText(item))}</li>`).join("")}</ul>`;
}

function stepHtml(block, data, next) {
  const done = Boolean(block.completed);
  const pill = done ? '<span class="pill pill-done">Completado</span>' : block === data.nextStep ? '<span class="pill pill-next">Siguiente</span>' : "";
  // Línea hacia la casilla siguiente: color del eje solo entre dos pasos completados
  const connector = next ? `<span class="connector" style="background:${done && next.completed ? data.theme.color : LINE_IDLE}"></span>` : "";
  const sections = getStepSections(block)
    .map(
      (section) =>
        `<div class="section-title">${escapeHtml(normalizeInlineText(section.title))}</div>${
          section.text ? `<p class="text">${escapeHtml(normalizeInlineText(section.text))}</p>` : ""
        }${bulletListHtml(section.items)}`
    )
    .join("");

  return `
    <section class="step">
      ${connector}
      <span class="checkbox ${done ? "checked" : ""}">${done ? CHECK_SVG : ""}</span>
      <div class="step-head"><span class="step-title">${escapeHtml(normalizeInlineText(block.stepLabel || "Paso"))}</span>${pill}</div>
      ${block.description ? `<p class="text">${escapeHtml(normalizeInlineText(block.description))}</p>` : ""}
      ${block.actions?.length ? `<div class="label">Acciones</div>${bulletListHtml(block.actions)}` : ""}
      ${sections}
    </section>`;
}

function fieldHtml(label, value, width) {
  return `<div class="field" style="${width ? `flex:0 0 ${width}pt` : "flex:1 1 auto"}"><div class="field-label">${label}</div><div class="field-value">${
    value ? escapeHtml(value) : "&nbsp;"
  }</div></div>`;
}

function progressHtml(data) {
  if (!data.total) return "";
  if (data.total > MAX_SEGMENTS) {
    return `<div class="bar"><span class="bar-fill" style="width:${(data.completed / data.total) * 100}%;background:${data.theme.color}"></span></div>`;
  }
  return `<div class="segments">${Array.from({ length: data.total }, (_, index) =>
    index < data.completed ? `<span class="segment done" style="background:${data.theme.color}"></span>` : '<span class="segment"></span>'
  ).join("")}</div>`;
}

// Líneas de firma. Con firma y/o aclaración: dos columnas que crecen juntas y apoyan su contenido sobre la línea
// (misma posición que en el PDF). Sin firma ni nombre: el marcado de siempre.
function signaturesHtml(data) {
  const { signature } = data;
  const { profesional, cargo } = data.fields;
  if (!signature && !profesional) {
    return `<div class="signatures">${SIGNATURE_LABELS.map((label) => `<div>${escapeHtml(label)}</div>`).join("")}</div>`;
  }
  const [signatureLabel, clarificationLabel] = SIGNATURE_LABELS;
  const signatureContent = signature ? `<img class="signature-img" src="${escapeHtml(signature)}" alt="Firma del profesional" />` : "";
  const clarificationContent = profesional
    ? `<span class="clarification-name">${escapeHtml(profesional)}</span>${cargo ? `<span class="clarification-role">${escapeHtml(cargo)}</span>` : ""}`
    : "";
  const column = (content, label) =>
    `<div class="sig-col"><div class="sig-above">${content}</div><div class="sig-line">${escapeHtml(label)}</div></div>`;
  return `<div class="signatures filled">${column(signatureContent, signatureLabel)}${column(clarificationContent, clarificationLabel)}</div>`;
}

export function buildPrintableHtml(options) {
  const data = prepareDocument(options);
  const logoUrl = options.logoUrl || "/logo-dge-mendoza.png";
  const labelColor = labelTextColor(data.theme);

  const stepBlocks = data.blocks.filter((block) => block.type === "step");
  const body = data.blocks
    .map((block, index) => {
      if (block.type === "heading") return `<h3 class="heading">${escapeHtml(normalizeInlineText(block.text))}</h3>`;
      if (block.type === "paragraph") return `<p class="paragraph">${escapeHtml(normalizeInlineText(block.text))}</p>`;
      if (block.type === "list") return bulletListHtml(block.items);
      if (block.type !== "step") return "";
      // La línea solo une pasos consecutivos sin un encabezado en medio
      const following = data.blocks.slice(index + 1).find((item) => item.type === "step" || item.type === "heading");
      return stepHtml(block, data, following?.type === "step" ? following : null);
    })
    .join("");

  const stripe = STRIPE_X.map(
    (x, index) => `<span style="left:${x}pt;background:${STRIPE_COLORS[index]}"></span>`
  ).join("");

  const closing = escapeHtml(CLOSING_NOTE).replace(escapeHtml(CLOSING_HIGHLIGHT), `<mark>${escapeHtml(CLOSING_HIGHLIGHT)}</mark>`);

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(data.titulo)}</title>
<style>
  @page { size: A4; margin: 0 18mm 20mm;
    @bottom-left { content: "${escapeHtml(FOOTER_TEXT)}"; font: italic 8.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: ${NAVY}; }
    @bottom-right { content: "Página " counter(page) " de " counter(pages); font: italic 8.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: ${NAVY}; } }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { color: ${NAVY}; font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 11pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  p { margin: 0; }
  /* La franja va en el <thead> de una tabla: el navegador lo repite en cada página como contenido normal (no se superpone al texto) */
  table.sheet { width: 100%; border-collapse: collapse; }
  table.sheet > thead { display: table-header-group; }
  table.sheet td { padding: 0; }
  .band { position: relative; height: 18mm; margin: 0 -18mm; }
  .band span { position: absolute; top: -${STRIPE_OUT}pt; width: ${STRIPE_W}pt; height: ${STRIPE_H}pt; border-radius: 0 0 ${STRIPE_RADIUS}pt ${STRIPE_RADIUS}pt; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15pt; }
  .top img { height: ${LOGO_HEIGHT}pt; width: auto; display: block; }
  .generated { font-style: italic; font-size: 8.5pt; margin-top: 4pt; }
  .eje { display: inline-block; height: 18pt; line-height: 18pt; padding: 0 9pt; border-radius: 4pt; background: ${data.theme.color}; color: ${labelColor}; font-weight: 700; font-size: 8.5pt; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 14pt; }
  .kicker { font-weight: 700; font-style: italic; font-size: 9.5pt; text-transform: uppercase; }
  h1 { margin: 4pt 0 0; font-size: 15.5pt; line-height: 20pt; font-weight: 700; }
  .subtitle { margin-top: 6pt; font-style: italic; font-size: 10.5pt; }
  .fields { display: flex; gap: 16pt; margin-top: 18pt; }
  .field-label { font-weight: 700; font-style: italic; font-size: 8pt; text-transform: uppercase; }
  .field-value { font-size: 11pt; line-height: 14pt; border-bottom: 0.7pt solid ${LINE_FIELD}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .progress-head { display: flex; justify-content: space-between; margin-top: 28pt; font-size: 9.5pt; font-weight: 700; }
  .progress-head span:first-child { font-style: italic; }
  .segments { display: flex; gap: 4pt; margin-top: 6pt; }
  .segment { flex: 1 1 0; height: 5pt; border-radius: 2.5pt; background: ${LINE_SOFT}; }
  .segment.done { box-shadow: inset 0 0 0 0.6pt ${NAVY}; }
  .bar { position: relative; height: 5pt; margin-top: 6pt; border-radius: 2.5pt; background: ${LINE_SOFT}; overflow: hidden; }
  .bar-fill { position: absolute; inset: 0 auto 0 0; border-radius: 2.5pt; }
  .steps { margin-top: 20pt; }
  .step { position: relative; padding-left: ${STEP_INDENT}pt; padding-bottom: 16pt; break-inside: avoid; page-break-inside: avoid; orphans: 2; widows: 2; }
  .checkbox { position: absolute; left: 0; top: 1pt; width: ${CHECKBOX}pt; height: ${CHECKBOX}pt; border: 0.8pt solid ${NAVY}; border-radius: 3pt; background: ${LILAC}; }
  .checkbox.checked { background: ${NAVY}; }
  .checkbox svg { display: block; width: 100%; height: 100%; }
  .connector { position: absolute; left: ${CHECKBOX / 2 - 0.8}pt; top: ${CHECKBOX + 2}pt; bottom: -1pt; width: 1.6pt; }
  .step-head { display: flex; justify-content: space-between; align-items: center; min-height: 18pt; }
  .step-title { font-weight: 700; font-style: italic; font-size: 11.5pt; }
  .pill { font-weight: 700; font-size: 7.5pt; letter-spacing: 0.08em; text-transform: uppercase; padding: 2pt 7pt; border-radius: 2pt; }
  .pill-done { background: ${DONE_BG}; color: ${DONE_TEXT}; }
  .pill-next { background: ${NAVY}; color: #fff; }
  .text { font-size: 11pt; line-height: 15.5pt; }
  .label { margin-top: 6pt; font-weight: 700; font-style: italic; font-size: 8pt; text-transform: uppercase; }
  .section-title, .heading { margin: 8pt 0 0; font-weight: 700; font-style: italic; font-size: 11.5pt; line-height: 16pt; }
  .heading { margin: 10pt 0 6pt ${STEP_INDENT}pt; break-after: avoid; page-break-after: avoid; }
  .paragraph { font-style: italic; font-size: 10.5pt; line-height: 15pt; margin-bottom: 8pt; }
  .bullets { list-style: none; margin: 1pt 0 0; padding: 0; }
  .bullets li { position: relative; padding-left: 16pt; font-style: italic; font-size: 10.5pt; line-height: 15pt; }
  .bullets li::before { content: ""; position: absolute; left: 3pt; top: 5.4pt; width: 4.2pt; height: 4.2pt; background: ${data.theme.color}; box-shadow: inset 0 0 0 0.6pt ${NAVY}; }
  .closing { break-inside: avoid; page-break-inside: avoid; margin-top: 20pt; }
  .note { position: relative; padding: 15pt 20pt; border-radius: 5pt; background: ${NOTE_BG}; overflow: hidden; font-weight: 700; font-style: italic; font-size: 10.5pt; line-height: 15pt; }
  .note::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 4pt; background: ${NOTE_BAR}; }
  .note mark { background: ${HIGHLIGHT}; color: inherit; }
  .signatures { display: flex; gap: 30pt; margin-top: 52pt; }
  .signatures div { flex: 1 1 0; border-top: 0.7pt solid ${LINE_FIELD}; padding-top: 5pt; font-style: italic; font-size: 9pt; }
  .signatures.filled { margin-top: 0; align-items: stretch; }
  .signatures.filled div { flex: none; border-top: 0; padding-top: 0; font-style: normal; font-size: inherit; }
  .signatures.filled .sig-col { flex: 1 1 0; display: flex; flex-direction: column; }
  .signatures.filled .sig-above { flex: 1 1 auto; min-height: ${SIGNATURE_LINE_OFFSET}pt; display: flex; flex-direction: column; justify-content: flex-end; padding: 7pt 0 3pt ${SIGNATURE_INSET}pt; }
  .signatures.filled .sig-line { border-top: 0.7pt solid ${LINE_FIELD}; padding-top: 5pt; font-style: italic; font-size: 9pt; }
  .signature-img { display: block; max-width: ${SIGNATURE_MAX_WIDTH}pt; max-height: ${SIGNATURE_MAX_HEIGHT}pt; width: auto; height: auto; }
  .clarification-name { display: block; font-size: ${CLARIFICATION_NAME.size}pt; line-height: ${CLARIFICATION_NAME.lineHeight}pt; overflow-wrap: anywhere; }
  .clarification-role { display: block; font-size: ${CLARIFICATION_ROLE.size}pt; line-height: ${CLARIFICATION_ROLE.lineHeight}pt; color: ${MUTED_TEXT}; overflow-wrap: anywhere; }
  @media screen { body { max-width: 210mm; margin: 0 auto; padding: 18mm; } .band { display: none; } }
</style>
</head>
<body>
  <table class="sheet">
  <thead><tr><td><div class="band" aria-hidden="true">${stripe}</div></td></tr></thead>
  <tbody><tr><td>
  <main>
    <div class="top"><img id="logo" src="${escapeHtml(logoUrl)}" alt="DGE · Dirección de Acompañamiento Escolar" /><span class="generated">${escapeHtml(data.generatedLabel)}</span></div>
    ${data.ejeLabel ? `<div class="eje">${escapeHtml(data.ejeLabel)}</div>` : ""}
    <div class="kicker">${escapeHtml(KICKER)}</div>
    <h1>${escapeHtml(data.titulo)}</h1>
    <p class="subtitle">${escapeHtml(SUBTITLE)}</p>
    <div class="fields">${fieldHtml("Escuela", data.fields.escuela)}</div>
    <div class="fields" style="margin-top:14pt">${fieldHtml("Fecha", data.fields.fecha, 110)}${fieldHtml("Hora", data.fields.hora, 70)}${fieldHtml(
      "Profesional que interviene",
      data.fields.profesional
    )}</div>
    ${stepBlocks.length ? `<div class="progress-head"><span>AVANCE DEL PROTOCOLO</span><span>${escapeHtml(data.progressLabel)}</span></div>${progressHtml(data)}` : ""}
    <div class="steps">${body}</div>
    <div class="closing">
      <div class="note">${closing}</div>
      ${signaturesHtml(data)}
    </div>
  </main>
  </td></tr></tbody>
  </table>
  <script>
    (function () {
      var printed = false;
      function go() {
        if (printed) return;
        printed = true;
        setTimeout(function () { window.focus(); window.print(); }, 150);
      }
      var logo = document.getElementById("logo");
      if (!logo || logo.complete) go();
      else { logo.addEventListener("load", go); logo.addEventListener("error", go); }
      window.addEventListener("afterprint", function () { window.close(); });
    })();
  </script>
</body>
</html>`;
}
