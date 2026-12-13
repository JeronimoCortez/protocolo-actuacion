import { jsPDF } from "jspdf";
import { formatIsoDate, hexToRgb, sanitizeSignature } from "./protocolPdf";
import { COMO_SE_VIO, LUGARES_FRECUENTES, REDES_SOCIALES, RIESGOS } from "../data/paradero";

// Informe por Averiguación de Paradero, con el diseño, los textos y el orden de los originales
// (app/data/comunicados/Informe_Averiguacion_de_Paradero_*.pdf). Ningún campo es obligatorio: lo que falta sale como
// celda o línea en blanco y las casillas sin elegir, vacías, para completar a mano. No se agrega ningún dato automático.

// Colores del proyecto (globals.css / colores-protocolo.css)
const NAVY = "#212651"; // --ds-navy-900: barras de sección, etiquetas
const TEXT = "#1F2433"; // --ds-n-900: textos y datos cargados
const MUTED = "#5B6278"; // --ds-n-600: notas y pie
const LABEL_BG = "#EEF1F8"; // --ds-navy-100: fondo de las etiquetas
const BORDER = "#9AA0C0"; // mismo gris azulado de las líneas de campo del Anexo I
const YELLOW = "#FFCD37"; // número de sección
const WHITE = "#FFFFFF";
// Franja de 11 colores (--ds-stripe-1 … --ds-stripe-11)
const STRIPE_COLORS = ["#D74F4F", "#A7C958", "#6A984D", "#386640", "#1B52C0", "#3767A9", "#66A3D9", "#A0DAF5", "#593BB2", "#7E6BFE", "#B8B0FE"];
const STRIPE_H = 10;

const X0 = 32;
const X1 = 563.3;
const WIDTH = X1 - X0;
const PAGE_TOP = 26;
const PAGE_BOTTOM = 800;
const FOOTER_BASELINE = 823;
const SECTION_GAP = 11;
const BAR_HEIGHT = 20;
const BAR_GAP = 5;
const BOX = 9.2;
// Fila con casilla: casilla, etiqueta y línea para completar
const CHECK_TEXT_X = 48;
const LINE_END = 562;

const FOOTER_TEXT =
  "Protocolo de Actuación ante Situaciones Emergentes en el Ámbito Educativo · DAE – DGE Mendoza · Informe por Averiguación de Paradero · Pág.";
const TITLE = "Informe por Averiguación de Paradero";
const PHOTO_HINT = "Adjuntar fotografía reciente (si se encuentra disponible; no demorar el informe si no se posee)";

// Etiquetas y datos de las celdas
const LABEL = { style: "bold", size: 8.3, lineHeight: 10 };
const VALUE = { style: "normal", size: 9, lineHeight: 11 };
const CHECK_LABEL = { style: "normal", size: 8.8 };

// Columnas: pares etiqueta/dato de las grillas y tabla de acciones
const PAIR = [111.6, 154];
const PAIR_FULL = [111.6, WIDTH - 111.6];
const ACTION_COLUMNS = [138, 166, 100, WIDTH - 404];
const HEADER_COLUMNS = [92, 112, 92, WIDTH - 296];
const NNA_COLUMNS = [110, 250];
const PHOTO_X = 404;
const RISK_COLUMNS = [32.4, 165.2, 298, 430.9];

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
// Texto multilínea: conserva los saltos de párrafo y limpia los espacios de cada uno
const cleanParagraphs = (value) =>
  String(value ?? "")
    .split(/\r?\n/)
    .map(clean)
    .filter(Boolean)
    .join("\n");

function joinDateTime(fecha, hora) {
  const date = formatIsoDate(fecha);
  const time = /^\d{2}:\d{2}/.test(String(hora || "")) ? `${String(hora).slice(0, 5)} h` : "";
  if (date && time) return `${date}, ${time}`;
  return date || time;
}

// Solo se acepta la foto que arma el formulario (JPEG reducido en dataURL)
const sanitizePhoto = (value) => (typeof value === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) ? value : null);

// Mezcla el color con blanco (panel claro del membrete)
function tint(hex, amount) {
  return `#${hexToRgb(hex)
    .map((channel) => Math.round(255 - (255 - channel) * amount).toString(16).padStart(2, "0"))
    .join("")}`;
}

function prepareParadero(form = {}, variante) {
  const acciones = form.acciones ?? {};
  const selected = (key) => (Array.isArray(form[key]) ? form[key] : []);
  const comoSeVio = selected("comoSeVio");
  const lugares = selected("lugares");
  const riesgos = selected("riesgos");
  return {
    informeNumero: clean(form.informeNumero),
    fechaConfeccion: formatIsoDate(form.fechaConfeccion),
    horaConfeccion: /^\d{2}:\d{2}/.test(String(form.horaConfeccion || "")) ? `${String(form.horaConfeccion).slice(0, 5)} h` : "",
    incidente911: clean(form.incidente911),
    escuela: clean(form.escuela),
    directivo: clean(form.directivo),
    escuelaDireccion: clean(form.escuelaDireccion),
    escuelaTelefono: clean(form.escuelaTelefono),
    escuelaMail: clean(form.escuelaMail),
    acciones: variante.acciones.map((accion) => ({
      label: accion.label,
      registro: cleanParagraphs(acciones[accion.id]?.registro),
      responsable: cleanParagraphs(acciones[accion.id]?.responsable),
      observacion: cleanParagraphs(acciones[accion.id]?.observacion),
    })),
    nnaNombre: clean(form.nnaNombre),
    nnaDni: clean(form.nnaDni),
    nnaFechaNacimiento: formatIsoDate(form.nnaFechaNacimiento),
    nnaEdad: clean(form.nnaEdad),
    nnaNacionalidad: clean(form.nnaNacionalidad),
    foto: sanitizePhoto(form.foto),
    altura: clean(form.altura),
    peso: clean(form.peso),
    contextura: clean(form.contextura),
    colorPiel: clean(form.colorPiel),
    colorOjos: clean(form.colorOjos),
    cabello: clean(form.cabello),
    senas: cleanParagraphs(form.senas),
    vestSuperior: clean(form.vestSuperior),
    vestInferior: clean(form.vestInferior),
    calzado: clean(form.calzado),
    vestOtros: clean(form.vestOtros),
    ausenciaFechaHora: joinDateTime(form.ausenciaFecha, form.ausenciaHora),
    ultimaPersona: clean(form.ultimaPersona),
    lugar: clean(form.lugar),
    // El detalle solo vale si su casilla está tildada (en el formulario se pide recién al tildarla)
    comoSeVio: COMO_SE_VIO.map((option) => ({
      label: option.label,
      checked: comoSeVio.includes(option.value),
      detail: option.detailKey ? (comoSeVio.includes(option.value) ? clean(form[option.detailKey]) : "") : null,
    })),
    lugares: LUGARES_FRECUENTES.map((option) => ({
      label: option.label,
      checked: lugares.includes(option.value),
      detail: lugares.includes(option.value) ? clean(form[option.detailKey]) : "",
    })),
    redes: REDES_SOCIALES.map((red) => ({ label: red.label, value: clean(form[red.key]) })),
    ausentismoProlongado: clean(form.ausentismoProlongado),
    cantidadFaltas: clean(form.cantidadFaltas),
    saludMental: clean(form.saludMental),
    medicacion: clean(form.medicacion),
    autolesiones: clean(form.autolesiones),
    consumo: clean(form.consumo),
    sustancias: clean(form.sustancias),
    riesgos: RIESGOS.map((option) => ({
      value: option.value,
      label: option.label,
      checked: riesgos.includes(option.value),
    })),
    riesgoOtro: riesgos.includes("otro") ? clean(form.riesgoOtro) : "",
    observaciones: cleanParagraphs(form.observaciones),
    situacionEmocional: cleanParagraphs(form.situacionEmocional),
    manifestaciones: cleanParagraphs(form.manifestaciones),
    conflictos: cleanParagraphs(form.conflictos),
    personasPosibles: cleanParagraphs(form.personasPosibles),
    firma: sanitizeSignature(form.firma),
    firmaAclaracion: clean(form.firmaAclaracion),
  };
}

// `variante`: una de PARADERO_VARIANTES (data/paradero.js).
// `icono` (opcional): { data } con el PNG del eje en dataURL (public/icons/ejes). Sin icono se dibuja el círculo del eje.
export function createParaderoPdf(form, variante, { icono = null } = {}) {
  if (!variante) throw new Error("Falta la variante del informe.");
  const data = prepareParadero(form, variante);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  let y = PAGE_TOP;

  const setFill = (hex) => doc.setFillColor(...hexToRgb(hex));
  const setDraw = (hex) => doc.setDrawColor(...hexToRgb(hex));
  const setText = (hex) => doc.setTextColor(...hexToRgb(hex));
  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  const measure = (text, style, size) => {
    setFont(style, size);
    return doc.getTextWidth(text);
  };

  // Renglones de un texto (con saltos de párrafo) dentro de un ancho
  function wrap(text, width, { style, size }) {
    if (!text) return [];
    setFont(style, size);
    return String(text)
      .split("\n")
      .flatMap((paragraph) => doc.splitTextToSize(paragraph, width));
  }

  function drawLines(lines, x, firstBaseline, { style, size, lineHeight }, color = TEXT, align = "left") {
    setFont(style, size);
    setText(color);
    lines.forEach((line, index) => doc.text(line, x, firstBaseline + index * lineHeight, align === "center" ? { align } : undefined));
  }

  // Bloque de renglones centrado verticalmente en una celda
  function drawCentered(lines, x, top, height, font, color) {
    if (!lines.length) return;
    const block = (lines.length - 1) * font.lineHeight + font.size;
    drawLines(lines, x, top + (height - block) / 2 + font.size * 0.82, font, color);
  }

  function cell(x, top, width, height, fill) {
    doc.setLineWidth(0.5);
    setFill(fill);
    setDraw(BORDER);
    doc.rect(x, top, width, height, "FD");
  }

  function drawBox(x, top, checked) {
    doc.setLineWidth(0.8);
    setDraw(checked ? NAVY : BORDER);
    setFill(checked ? NAVY : WHITE);
    doc.rect(x, top, BOX, BOX, "FD");
    if (checked) {
      // Misma tilde que las casillas de la Hoja de ruta y del Anexo I, a escala
      const k = BOX / 14;
      setDraw(WHITE);
      doc.setLineWidth(1.3);
      doc.setLineCap("round");
      doc.setLineJoin("round");
      doc.lines([[2.8 * k, 2.8 * k], [5.2 * k, -6 * k]], x + 3.4 * k, top + 7.2 * k, [1, 1], "S", false);
      doc.setLineCap("butt");
      doc.setLineJoin("miter");
    }
  }

  function fieldLine(x1, x2, baseline) {
    setDraw(BORDER);
    doc.setLineWidth(0.6);
    doc.line(x1, baseline + 3, x2, baseline + 3);
  }

  const spacer = (height) => ({ height, spacer: true, draw: () => {} });

  /* ------------------------------------------------------------- Filas del informe ------------------------------------------------------------- */

  // Barra azul de sección: número en amarillo y título en blanco
  const sectionBar = (numero, titulo) => ({
    height: BAR_HEIGHT + BAR_GAP,
    draw: (top) => {
      setFill(NAVY);
      doc.rect(X0, top, WIDTH, BAR_HEIGHT, "F");
      setFont("bold", 11);
      setText(YELLOW);
      doc.text(String(numero), X0 + 8, top + 14.6);
      setFont("bold", 9.5);
      setText(WHITE);
      doc.text(titulo, X0 + 22, top + 14);
    },
  });

  // Renglón de texto suelto (notas, títulos de bloque). `parts`: [{ text, style, size, color }]
  const textRow = (parts, { height = 20, baseline = 15 } = {}) => ({
    height,
    draw: (top) => {
      let x = X0;
      parts.forEach((part) => {
        setFont(part.style, part.size);
        setText(part.color ?? TEXT);
        doc.text(part.text, x, top + baseline);
        x += doc.getTextWidth(part.text);
      });
    },
  });

  // Fila de grilla: pares [etiqueta, dato, ancho etiqueta, ancho dato] uno al lado del otro. Crece con el texto.
  function gridRow(pairs, { minHeight = 24, valueAlign = "center" } = {}) {
    const prepared = pairs.map(([label, value, labelWidth, valueWidth]) => ({
      labelLines: wrap(label, labelWidth - 8, LABEL),
      valueLines: wrap(value, valueWidth - 8, VALUE),
      labelWidth,
      valueWidth,
    }));
    const height = Math.max(
      minHeight,
      ...prepared.map((pair) => Math.max(pair.labelLines.length * LABEL.lineHeight, pair.valueLines.length * VALUE.lineHeight) + 10)
    );
    return {
      height,
      draw: (top) => {
        let x = X0;
        prepared.forEach((pair) => {
          cell(x, top, pair.labelWidth, height, LABEL_BG);
          drawCentered(pair.labelLines, x + 4, top, height, LABEL, NAVY);
          cell(x + pair.labelWidth, top, pair.valueWidth, height, WHITE);
          if (valueAlign === "top") drawLines(pair.valueLines, x + pair.labelWidth + 4, top + 6 + VALUE.size * 0.82, VALUE);
          else drawCentered(pair.valueLines, x + pair.labelWidth + 4, top, height, VALUE, TEXT);
          x += pair.labelWidth + pair.valueWidth;
        });
      },
    };
  }

  // Tabla de columnas: fila de títulos (fondo claro) y filas de datos; la primera columna es la etiqueta de la fila
  function tableHeaderRow(labels, columns, height) {
    return {
      height,
      draw: (top) => {
        let x = X0;
        labels.forEach((label, index) => {
          cell(x, top, columns[index], height, LABEL_BG);
          drawCentered(wrap(label, columns[index] - 8, LABEL), x + 4, top, height, LABEL, NAVY);
          x += columns[index];
        });
      },
    };
  }

  function tableValueRow(values, columns, height) {
    const lines = values.map((value, index) => wrap(value, columns[index] - 8, VALUE));
    const rowHeight = Math.max(height, ...lines.map((cellLines) => cellLines.length * VALUE.lineHeight + 12));
    return {
      height: rowHeight,
      draw: (top) => {
        let x = X0;
        lines.forEach((cellLines, index) => {
          cell(x, top, columns[index], rowHeight, WHITE);
          drawCentered(cellLines, x + 4, top, rowHeight, VALUE, TEXT);
          x += columns[index];
        });
      },
    };
  }

  function actionRow(accion) {
    const labelLines = wrap(accion.label, ACTION_COLUMNS[0] - 8, LABEL);
    const valueLines = [accion.registro, accion.responsable, accion.observacion].map((value, index) =>
      wrap(value, ACTION_COLUMNS[index + 1] - 8, VALUE)
    );
    const height = Math.max(60, labelLines.length * LABEL.lineHeight + 12, ...valueLines.map((cellLines) => cellLines.length * VALUE.lineHeight + 12));
    return {
      height,
      draw: (top) => {
        cell(X0, top, ACTION_COLUMNS[0], height, LABEL_BG);
        drawCentered(labelLines, X0 + 4, top, height, LABEL, NAVY);
        let x = X0 + ACTION_COLUMNS[0];
        valueLines.forEach((cellLines, index) => {
          const width = ACTION_COLUMNS[index + 1];
          cell(x, top, width, height, WHITE);
          drawLines(cellLines, x + 4, top + 6 + VALUE.size * 0.82, VALUE);
          x += width;
        });
      },
    };
  }

  // Casilla con su etiqueta y, si lleva detalle, la línea hasta el margen con el dato encima.
  // Un detalle largo sigue en renglones con línea debajo de la etiqueta.
  function checkRows({ label, checked, detail }, { height = 20, x = X0 + 0.4 } = {}) {
    const textX = x + (CHECK_TEXT_X - X0 - 0.4);
    const labelWidth = measure(label, CHECK_LABEL.style, CHECK_LABEL.size);
    const lineStart = textX + labelWidth + 6;
    const hasLine = detail !== null && detail !== undefined;
    let first = "";
    let rest = [];
    if (hasLine && detail) {
      setFont(VALUE.style, VALUE.size);
      const words = detail.split(" ");
      // Primer renglón: lo que entra a continuación de la etiqueta
      while (words.length && measure(first ? `${first} ${words[0]}` : words[0], VALUE.style, VALUE.size) <= LINE_END - lineStart - 4) {
        first = first ? `${first} ${words.shift()}` : words.shift();
      }
      if (words.length) rest = wrap(words.join(" "), LINE_END - textX - 4, VALUE);
    }
    const rows = [
      {
        height,
        draw: (top) => {
          const baseline = top + height / 2 + 3;
          drawBox(x, baseline - BOX + 1.4, checked);
          setFont(CHECK_LABEL.style, CHECK_LABEL.size);
          setText(TEXT);
          doc.text(label, textX, baseline);
          if (hasLine) {
            fieldLine(lineStart, LINE_END, baseline);
            if (first) drawLines([first], lineStart + 2, baseline, VALUE);
          }
        },
      },
    ];
    rest.forEach((line) => {
      rows.push({
        height: 16,
        draw: (top) => {
          const baseline = top + 11;
          fieldLine(textX, LINE_END, baseline);
          drawLines([line], textX + 2, baseline, VALUE);
        },
      });
    });
    return rows;
  }

  // Recuadro de texto largo: título sobre fondo claro y cuerpo con renglones; puede seguir en la hoja siguiente
  function boxRows(label, text, minBody) {
    const header = {
      height: 17,
      draw: (top) => {
        cell(X0, top, WIDTH, 17, LABEL_BG);
        drawLines([label], X0 + 4, top + 11.6, LABEL, NAVY);
      },
    };
    const lines = wrap(text, WIDTH - 12, VALUE);
    const lineHeight = 12;
    const padding = 7;
    if (!lines.length) {
      return [
        header,
        {
          height: minBody,
          draw: (top) => cell(X0, top, WIDTH, minBody, WHITE),
        },
      ];
    }
    // Un renglón por fila (para poder cortar entre hojas); el último completa el alto mínimo del recuadro
    const bodyHeight = Math.max(minBody, lines.length * lineHeight + padding * 2);
    return [
      header,
      ...lines.map((line, index) => {
        const isFirst = index === 0;
        const isLast = index === lines.length - 1;
        const height = (isFirst ? padding : 0) + lineHeight + (isLast ? bodyHeight - lines.length * lineHeight - padding : 0);
        return {
          height,
          draw: (top) => {
            setFill(WHITE);
            doc.rect(X0, top, WIDTH, height, "F");
            setDraw(BORDER);
            doc.setLineWidth(0.5);
            doc.line(X0, top, X0, top + height);
            doc.line(X1, top, X1, top + height);
            if (isLast) doc.line(X0, top + height, X1, top + height);
            drawLines([line], X0 + 6, top + (isFirst ? padding : 0) + 9, VALUE);
          },
        };
      }),
    ];
  }

  /* -------------------------------------------------------------- Paginación -------------------------------------------------------------- */

  function drawStripe() {
    const width = pageWidth / STRIPE_COLORS.length;
    STRIPE_COLORS.forEach((color, index) => {
      setFill(color);
      // Se superponen medio punto para que no quede una raya blanca entre colores
      doc.rect(index * width, 0, width + 0.5, STRIPE_H, "F");
    });
  }

  function newPage() {
    doc.addPage();
    drawStripe();
    y = PAGE_TOP;
  }

  function drawRows(rows) {
    rows.forEach((row) => {
      row.draw(y);
      y += row.height;
    });
  }

  // Cada sección se mantiene entera en una hoja si entra; si no, se corta entre filas dejando la barra con al menos
  // `minFirst` filas y sin dejar una sola fila sola en la hoja siguiente.
  function place(rows, { minFirst = 2 } = {}) {
    let pending = rows;
    let first = true;
    const total = pending.reduce((sum, row) => sum + row.height, 0);
    if (y > PAGE_TOP && total > PAGE_BOTTOM - y && total <= PAGE_BOTTOM - PAGE_TOP) newPage();
    while (pending.length) {
      if (y === PAGE_TOP) while (pending.length && pending[0].spacer) pending = pending.slice(1);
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
      if (pending.length - fit < 2 && fit > 2) fit = pending.length - 2;
      const needed = first ? Math.min(minFirst + 1, pending.length) : 1;
      if (y > PAGE_TOP && fit < needed) {
        newPage();
        continue;
      }
      // Una fila más alta que una hoja entera se dibuja igual (no se pierde el dato, aunque se corte)
      drawRows(pending.slice(0, Math.max(fit, 1)));
      pending = pending.slice(Math.max(fit, 1));
      newPage();
      first = false;
    }
  }

  /* ---------------------------------------------------------------- Membrete ---------------------------------------------------------------- */

  function drawLetterhead() {
    const top = 26;
    const height = 80;
    const panel = 82;
    setFill(tint(variante.color, 0.16));
    doc.rect(X0, top, panel, height, "F");
    setFill(variante.color);
    doc.rect(X0 + panel, top, WIDTH - panel, height, "F");

    let iconDrawn = false;
    if (icono?.data) {
      try {
        doc.addImage(icono.data, "PNG", X0 + 13, top + 12, 56, 56);
        iconDrawn = true;
      } catch {}
    }
    if (!iconDrawn) {
      setFill(variante.color);
      doc.circle(X0 + 41, top + 40, 28, "F");
    }

    const textX = X0 + panel + 16;
    setText(variante.textColor);
    setFont("bold", 8.6);
    doc.text(variante.kicker, textX, top + 19.8);
    setFont("bold", 22);
    doc.text(TITLE, textX, top + 47.9);
    setFont("italic", 8.8);
    doc.splitTextToSize(variante.subtitulo, X1 - textX - 14).slice(0, 2).forEach((line, index) => doc.text(line, textX, top + 64 + index * 11));
  }

  /* ---------------------------------------------------------------- Documento ---------------------------------------------------------------- */

  doc.setProperties({ title: `${TITLE} · Protocolo ${variante.id}` });
  drawStripe();
  drawLetterhead();

  // Encabezado: N° de informe, fecha, hora y constancia del 911
  y = 120;
  drawRows([
    tableHeaderRow(["N° de informe", "Fecha de confección", "Hora de confección", "Constancia del llamado al 911 (número de incidente)"], HEADER_COLUMNS, 22),
    tableValueRow([data.informeNumero, data.fechaConfeccion, data.horaConfeccion, data.incidente911], HEADER_COLUMNS, 24),
  ]);
  y += 1;

  // 1. Datos de la institución educativa
  place([
    spacer(SECTION_GAP),
    sectionBar(1, "DATOS DE LA INSTITUCIÓN EDUCATIVA"),
    gridRow([
      ["Escuela", data.escuela, ...PAIR],
      ["Directivo a cargo", data.directivo, ...PAIR],
    ]),
    gridRow([
      ["Dirección", data.escuelaDireccion, ...PAIR],
      ["Teléfono", data.escuelaTelefono, ...PAIR],
    ]),
    gridRow([["Correo electrónico", data.escuelaMail, ...PAIR_FULL]]),
  ]);

  // 2. Acciones realizadas desde la escuela
  place([
    spacer(SECTION_GAP),
    sectionBar(2, "ACCIONES REALIZADAS DESDE LA ESCUELA"),
    tableHeaderRow(["Acción", "Registro de lo actuado", "Responsable", "Observación"], ACTION_COLUMNS, 20),
    ...data.acciones.map(actionRow),
  ]);

  // 3. Identificación del NNA, con el recuadro de la fotografía a la derecha
  const nnaRows = [
    ["Apellido y nombre", data.nnaNombre],
    ["DNI", data.nnaDni],
    ["Fecha de nacimiento", data.nnaFechaNacimiento],
    ["Edad", data.nnaEdad],
    ["Nacionalidad", data.nnaNacionalidad],
  ].map(([label, value]) => gridRow([[label, value, ...NNA_COLUMNS]]));
  const nnaHeight = nnaRows.reduce((sum, row) => sum + row.height, 0);
  place([
    spacer(SECTION_GAP),
    sectionBar(3, "IDENTIFICACIÓN DEL NNA"),
    {
      height: nnaHeight,
      draw: (top) => {
        let rowTop = top;
        nnaRows.forEach((row) => {
          row.draw(rowTop);
          rowTop += row.height;
        });
        const boxWidth = X1 - PHOTO_X;
        const boxHeight = Math.min(nnaHeight, 120);
        let photoDrawn = false;
        if (data.foto) {
          try {
            const { width, height } = doc.getImageProperties(data.foto);
            const scale = Math.min((boxWidth - 8) / width, (boxHeight - 8) / height);
            const w = width * scale;
            const h = height * scale;
            doc.addImage(data.foto, "JPEG", PHOTO_X + (boxWidth - w) / 2, top + (boxHeight - h) / 2, w, h);
            photoDrawn = true;
          } catch {}
        }
        if (!photoDrawn) {
          const lines = wrap(PHOTO_HINT, boxWidth - 18, { style: "italic", size: 8.5 });
          const block = (lines.length - 1) * 10.5 + 8.5;
          drawLines(lines, PHOTO_X + boxWidth / 2, top + (boxHeight - block) / 2 + 7, { style: "italic", size: 8.5, lineHeight: 10.5 }, MUTED, "center");
        }
        setDraw(NAVY);
        doc.setLineWidth(0.9);
        doc.setLineDashPattern([3, 3], 0);
        doc.rect(PHOTO_X, top, boxWidth, boxHeight, "S");
        doc.setLineDashPattern([], 0);
      },
    },
  ]);

  // 4. Descripción física
  place([
    spacer(SECTION_GAP),
    sectionBar(4, "DESCRIPCIÓN FÍSICA"),
    textRow([{ text: "Consignar los datos de la forma más precisa posible", style: "italic", size: 8.8, color: MUTED }], { height: 16, baseline: 10 }),
    gridRow([
      ["Altura", data.altura, ...PAIR],
      ["Peso", data.peso, ...PAIR],
    ]),
    gridRow([
      ["Contextura", data.contextura, ...PAIR],
      ["Color de piel", data.colorPiel, ...PAIR],
    ]),
    gridRow([
      ["Color de ojos", data.colorOjos, ...PAIR],
      ["Cabello", data.cabello, ...PAIR],
    ]),
    gridRow([["Señas particulares (tatuajes, piercings, lunares, cicatrices, etc.)", data.senas, 159.4, WIDTH - 159.4]], { minHeight: 44 }),
  ]);

  // 5. Vestimenta al momento de ausentarse
  place([
    spacer(SECTION_GAP),
    sectionBar(5, "VESTIMENTA AL MOMENTO DE AUSENTARSE"),
    gridRow([
      ["Parte superior", data.vestSuperior, ...PAIR],
      ["Parte inferior", data.vestInferior, ...PAIR],
    ]),
    gridRow([
      ["Calzado", data.calzado, ...PAIR],
      ["Otros elementos", data.vestOtros, ...PAIR],
    ]),
  ]);

  // 6. Circunstancias de la ausencia
  place([
    spacer(SECTION_GAP),
    sectionBar(6, "CIRCUNSTANCIAS DE LA AUSENCIA"),
    gridRow([
      ["Fecha y hora estimada", data.ausenciaFechaHora, ...PAIR],
      ["Última persona que la vio", data.ultimaPersona, ...PAIR],
    ]),
    gridRow([["Lugar", data.lugar, ...PAIR_FULL]]),
    textRow([{ text: "Precisar, si es posible, cómo y con quién se vio al estudiante por última vez:", style: "bold", size: 8.8 }], { height: 26, baseline: 18 }),
    ...data.comoSeVio.flatMap((option) => checkRows(option)),
  ]);

  // 7. Información relevante para la búsqueda
  place([
    spacer(SECTION_GAP),
    sectionBar(7, "INFORMACIÓN RELEVANTE PARA LA BÚSQUEDA"),
    textRow(
      [
        { text: "Lugares frecuentes", style: "bold", size: 8.8 },
        { text: " (detallar los datos con la mayor precisión posible)", style: "normal", size: 8.8 },
      ],
      { height: 18, baseline: 10 }
    ),
    ...data.lugares.flatMap((option) => checkRows(option, { height: 24 })),
    textRow(
      [
        { text: "Redes sociales", style: "bold", size: 8.8 },
        { text: " (usuario y/o número de teléfono)", style: "normal", size: 8.8 },
      ],
      { height: 22, baseline: 14 }
    ),
    ...[0, 2, 4].map((index) =>
      gridRow([
        [data.redes[index].label, data.redes[index].value, ...PAIR],
        [data.redes[index + 1].label, data.redes[index + 1].value, ...PAIR],
      ])
    ),
  ]);

  // 8. Factores de vulnerabilidad y riesgo
  const otroRiesgo = data.riesgos.find((option) => option.value === "otro");
  const otroRows = checkRows({ label: otroRiesgo.label, checked: otroRiesgo.checked, detail: data.riesgoOtro }, { height: 22, x: RISK_COLUMNS[3] });
  place([
    spacer(SECTION_GAP),
    sectionBar(8, "FACTORES DE VULNERABILIDAD Y RIESGO"),
    gridRow(
      [
        ["Ausentismo prolongado", data.ausentismoProlongado, ...PAIR],
        ["Cantidad de faltas", data.cantidadFaltas, ...PAIR],
      ],
      { minHeight: 26 }
    ),
    gridRow(
      [
        ["Diagnóstico de salud mental (¿Cuál?)", data.saludMental, ...PAIR],
        ["Medicación diaria (¿Cuál?)", data.medicacion, ...PAIR],
      ],
      { minHeight: 26 }
    ),
    gridRow(
      [
        ["Conductas autolesivas", data.autolesiones, ...PAIR],
        ["Consumo problemático", data.consumo, ...PAIR],
      ],
      { minHeight: 26 }
    ),
    gridRow([["Sustancias", data.sustancias, ...PAIR_FULL]], { minHeight: 26 }),
    textRow([{ text: "Riesgos específicos", style: "bold", size: 8.8 }], { height: 22, baseline: 15 }),
    // 2 filas × 4 columnas; "Otro:" (última columna de la segunda fila) lleva su línea y, si es largo, sigue debajo
    ...[0, 1].map((rowIndex) => ({
      height: 22,
      draw: (top) => {
        RISK_COLUMNS.forEach((x, columnIndex) => {
          const option = data.riesgos[rowIndex * RISK_COLUMNS.length + columnIndex];
          if (option.value === "otro") {
            otroRows[0].draw(top);
            return;
          }
          checkRows({ ...option, detail: null }, { height: 22, x })[0].draw(top);
        });
      },
    })),
    ...otroRows.slice(1),
    spacer(12),
    ...boxRows("Observaciones", data.observaciones, 66),
  ]);

  // 9. Información de contexto
  place(
    [
      spacer(SECTION_GAP),
      sectionBar(9, "INFORMACIÓN DE CONTEXTO"),
      ...boxRows("Situación emocional previa a la ausencia", data.situacionEmocional, 92),
      spacer(8),
      ...boxRows("Manifestaciones realizadas antes de su ausencia", data.manifestaciones, 92),
      spacer(8),
      ...boxRows("Conflictos recientes", data.conflictos, 92),
      spacer(8),
      ...boxRows("Personas con quienes podría encontrarse", data.personasPosibles, 92),
    ],
    { minFirst: 2 }
  );

  // Cierre: firma y aclaración del directivo (firma manuscrita opcional) y lugar para el sello
  let signature = null;
  if (data.firma) {
    try {
      const { width, height } = doc.getImageProperties(data.firma);
      // Se achica para entrar y no se agranda más allá del tamaño real (0,75 pt por px)
      const scale = Math.min(170 / width, 50 / height, 0.75);
      if (width && height) signature = { width: width * scale, height: height * scale };
    } catch {}
  }
  const aclaracionLines = wrap(data.firmaAclaracion, 220, VALUE).slice(0, 2);
  const aboveLine = Math.max(64, (signature ? signature.height + 6 : 0) + aclaracionLines.length * VALUE.lineHeight + 8);
  place([
    {
      height: aboveLine + 22,
      draw: (top) => {
        const lineY = top + aboveLine;
        const columns = [
          { x1: 42, x2: 267.6, label: "Firma y aclaración del Directivo" },
          { x1: 327.6, x2: 553.3, label: "Sello de la Institución" },
        ];
        columns.forEach(({ x1, x2, label }) => {
          setDraw(TEXT);
          doc.setLineWidth(0.7);
          doc.line(x1, lineY, x2, lineY);
          setFont("bold", 8.5);
          setText(NAVY);
          doc.text(label, (x1 + x2) / 2, lineY + 12.7, { align: "center" });
        });
        const center = (columns[0].x1 + columns[0].x2) / 2;
        // La aclaración apoya sobre la línea y la firma va encima de la aclaración
        const baseline = lineY - 5 - (aclaracionLines.length - 1) * VALUE.lineHeight;
        if (aclaracionLines.length) drawLines(aclaracionLines, center, baseline, VALUE, TEXT, "center");
        if (signature) {
          const bottom = aclaracionLines.length ? baseline - VALUE.size - 3 : lineY - 3;
          try {
            doc.addImage(data.firma, "PNG", center - signature.width / 2, bottom - signature.height, signature.width, signature.height);
          } catch {}
        }
      },
    },
  ]);

  // Pie de todas las páginas
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    setFont("normal", 6.4);
    setText(MUTED);
    doc.text(`${FOOTER_TEXT} ${page}`, pageWidth / 2, FOOTER_BASELINE, { align: "center" });
  }
  return doc;
}
