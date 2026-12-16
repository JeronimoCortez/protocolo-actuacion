import { jsPDF } from "jspdf";
import { drawPdfStripe, formatIsoDate, hexToRgb, sanitizeSignature } from "./protocolPdf";
import { ACTA_LIBRO, CUMPLIO, FILAS_PASOS_MODELO, FILAS_PERSONAS_MODELO, GESTIONES, MODALIDADES, NIVELES, TURNOS } from "../data/actaSituaciones";

// Acta para registro de situaciones emergentes, con el diseño, los textos y las medidas del modelo
// (app/data/acta/Acta_Protocolo_Modelo.pdf). Ningún campo es obligatorio: lo que falta sale como línea o celda en
// blanco y las casillas sin elegir, vacías, para completar a mano. No se agrega ninguna fecha ni número automático.
// Si el relato o las tablas no entran en las 2 páginas del modelo, continúan en hojas nuevas ("Página X de N").

// Colores del modelo
const NAVY = "#272B5A"; // títulos y textos fijos
const LINE = "#262A59"; // líneas para completar, casillas y bordes de encabezado de tabla
const LABEL = "#3D4270"; // etiquetas de campo
const MUTED = "#555A7A"; // ayudas y pie
const GRID = "#999CB4"; // líneas internas de las tablas
const DASH = "#8A8CB0"; // recuadros punteados (pasos y sello)
const SEAL_TEXT = "#8A8DB0";
const NOTE_BG = "#EDF0F7";
const WHITE = "#FFFFFF";

const X0 = 57;
const X1 = 539.2;
const LINE_WIDTH = 0.75;
const BOX = 7.5;
// Alto de la letra sobre la línea de base, para pasar de "borde superior" del modelo a línea de base
const ASCENT = 0.905;
// Separación entre renglones para escribir (relato, orientaciones y campos que no entran en su línea)
const RULE_STEP = 13.09;
// Límite inferior del contenido: en la hoja 1 está la nota al pie; en las demás, el pie de página
const PAGE1_LIMIT = 735;
const PAGE_LIMIT = 800;
const CONT_TOP = 78.75;
const FOOTER_BASELINE = 826.5;

const TITLE = "PROTOCOLO DE ACTUACIÓN ANTE SITUACIONES EMERGENTES EN EL ÁMBITO ESCOLAR";
const SUBTITLE = "Acta para registro de situaciones emergentes";
const FOOTER_TEXT = "Protocolo de Actuación ante situaciones emergentes en el ámbito escolar · DGE Mendoza";
// Las instrucciones para el Libro de Actas están en data/actaSituaciones.js (las muestra también el formulario)
const INSTRUCTIONS = ACTA_LIBRO.intro;
const INSTRUCTION_STEPS = ACTA_LIBRO.pasos;
const FOOTNOTE = [
  [
    ["(1) ", "bold"],
    ["Tener en cuenta", "bolditalic"],
    [" que ante las siguientes situaciones el acta que debe labrarse es la del ", "italic"],
    ["ANEXO 1 del Protocolo", "bolditalic"],
    [":", "italic"],
  ],
  [
    ["Apartado 1.3.1:", "bolditalic"],
    [" Abuso sexual intrafamiliar, de adultos convivientes o del entorno cercano del NNA.", "italic"],
  ],
  [
    ["Apartado 1.4.1 a):", "bolditalic"],
    [" Violencia de adultos intrafamiliar o del entorno cercano, cuando se ejerce directamente contra el NNA.", "italic"],
  ],
  [
    ["Apartado 1.12:", "bolditalic"],
    [" Embarazos en niñas, adolescentes y personas con capacidad de gestar menores de 13 años.", "italic"],
  ],
];
const PASOS_HINT = "Consignar cada paso establecido en el Protocolo para la situación e indicar si se cumplió.";
const GEI_NOTE = [
  ["Recordar", "bolditalic"],
  [" que cada activación debe quedar registrada en GEI.", "normal"],
];

// Tablas: bordes de columna del modelo
const PERSONAS_COLUMNS = [57, 216.4, 278.6, 457.1, 539.2];
const PERSONAS_HEADERS = ["Nombre y apellido completo", "DNI", "Cargo / función / curso y división", "Rol"];
const PASOS_COLUMNS = [66.8, 94.9, 307.1, 395.6, 529.5];
const PASOS_HEADERS = ["N°", "Paso establecido en el Protocolo", "¿Se cumplió?", "Observaciones"];
const CELL = { size: 9, lineHeight: 10.5, padding: 4.5 };

// Firmas: tres columnas de 150 pt; la firma manuscrita se achica para entrar sobre la línea
const SIGNATURE_COLUMNS = [57, 223.2, 389.2];
const SIGNATURE_WIDTH = 150;
const SIGNATURE_MAX_WIDTH = 140;
const SIGNATURE_MAX_HEIGHT = 24;
const SIGNATURE_MAX_UPSCALE = 0.75;

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
// Texto multilínea: conserva los saltos de párrafo y limpia los espacios de cada uno
const cleanParagraphs = (value) =>
  String(value ?? "")
    .split(/\r?\n/)
    .map(clean)
    .filter(Boolean);
const formatTime = (value) => (/^\d{2}:\d{2}/.test(String(value || "")) ? `${String(value).slice(0, 5)} h` : "");

function prepareActa(form = {}) {
  const list = (value) => (Array.isArray(value) ? value : []);
  const modalidad = MODALIDADES.some((option) => option.value === form.modalidad) ? form.modalidad : "";
  return {
    actaNumero: clean(form.actaNumero),
    actaAnio: clean(form.actaAnio),
    folioNumero: clean(form.folioNumero),
    fechaActa: formatIsoDate(form.fechaActa),
    horaActa: formatTime(form.horaActa),
    eje: clean(form.eje),
    situacion: clean(form.situacion),
    escuelaNumero: clean(form.escuelaNumero),
    escuelaNombre: clean(form.escuelaNombre),
    niveles: list(form.niveles),
    modalidad,
    // El texto de "Otra" solo vale si esa es la modalidad elegida
    modalidadOtra: modalidad === "otra" ? clean(form.modalidadOtra) : "",
    turno: form.turno,
    gestion: form.gestion,
    regional: clean(form.regional),
    seccionSupervision: clean(form.seccionSupervision),
    departamento: clean(form.departamento),
    fechaHecho: formatIsoDate(form.fechaHecho),
    horaHecho: formatTime(form.horaHecho),
    lugarHecho: clean(form.lugarHecho),
    relato: cleanParagraphs(form.relato),
    orientaciones: cleanParagraphs(form.orientaciones),
    personas: list(form.personas).map((persona) => ({
      nombre: clean(persona?.nombre),
      dni: clean(persona?.dni),
      cargo: clean(persona?.cargo),
      rol: clean(persona?.rol),
    })),
    pasos: list(form.pasos).map((paso) => ({
      numero: clean(paso?.numero),
      paso: clean(paso?.paso),
      cumplio: CUMPLIO.some((option) => option.value === paso?.cumplio) ? paso.cumplio : "",
      observaciones: clean(paso?.observaciones),
    })),
    intervinientes: list(form.intervinientes).map((persona) => ({
      aclaracion: clean(persona?.aclaracion),
      dni: clean(persona?.dni),
      firma: sanitizeSignature(persona?.firma),
    })),
    directivo: {
      aclaracion: clean(form.directivo?.aclaracion),
      cargo: clean(form.directivo?.cargo),
      firma: sanitizeSignature(form.directivo?.firma),
    },
  };
}

export function createActaSituacionesPdf(form) {
  const data = prepareActa(form);
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  const setText = (hex) => doc.setTextColor(...hexToRgb(hex));
  const measure = (text, style, size) => {
    setFont(style, size);
    return doc.getTextWidth(text);
  };
  const write = (text, x, baseline, { style = "normal", size = 10, color = NAVY, align } = {}) => {
    setFont(style, size);
    setText(color);
    doc.text(text, x, baseline, align ? { align } : undefined);
  };
  // Texto con tramos de distinto estilo en el mismo renglón. El espacio entre tramos se mide aparte: jsPDF no
  // cuenta bien los espacios al final de un tramo.
  const writeRuns = (runs, x, baseline, size, color = NAVY) => {
    let cursor = x;
    runs.forEach(([text, style]) => {
      const leading = text.length - text.trimStart().length;
      const body = text.trim();
      cursor += leading * measure(" ", style, size);
      write(body, cursor, baseline, { style, size, color });
      cursor += measure(body, style, size);
      const trailing = text.length - text.trimEnd().length - (body ? 0 : leading);
      // Un poco de aire extra: la cursiva inclinada se pega al tramo siguiente
      if (trailing) cursor += trailing * measure(" ", style, size) + 1;
    });
  };
  const hline = (x1, x2, y, color = LINE) => {
    doc.setDrawColor(...hexToRgb(color));
    doc.setLineWidth(LINE_WIDTH);
    doc.line(x1, y, x2, y);
  };
  const vline = (x, y1, y2, color = GRID) => {
    doc.setDrawColor(...hexToRgb(color));
    doc.setLineWidth(LINE_WIDTH);
    doc.line(x, y1, x, y2);
  };
  const dashedRect = (x, y, width, height) => {
    doc.setDrawColor(...hexToRgb(DASH));
    doc.setLineWidth(LINE_WIDTH);
    doc.setLineDashPattern([2, 1.5], 0);
    doc.rect(x, y, width, height, "S");
    doc.setLineDashPattern([], 0);
  };

  function fitText(text, maxWidth, style, size) {
    if (!text || measure(text, style, size) <= maxWidth) return text;
    let cut = text;
    while (cut.length > 1 && measure(`${cut}…`, style, size) > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  // Dato en una línea de ancho fijo: se achica hasta 7 pt y, si aun así no entra, se recorta
  function writeFitted(text, x, maxWidth, baseline, sizes = [10, 9, 8, 7]) {
    if (!text) return;
    const size = sizes.find((candidate) => measure(text, "normal", candidate) <= maxWidth) ?? sizes[sizes.length - 1];
    write(fitText(text, maxWidth, "normal", size), x, baseline, { size });
  }

  // Casilla del modelo; tildada, con la misma marca que las casillas del Anexo I
  function drawBox(x, top, checked) {
    doc.setLineWidth(LINE_WIDTH);
    doc.setDrawColor(...hexToRgb(LINE));
    doc.setFillColor(...hexToRgb(checked ? LINE : WHITE));
    doc.rect(x, top, BOX, BOX, "FD");
    if (!checked) return;
    const k = BOX / 14;
    doc.setDrawColor(...hexToRgb(WHITE));
    doc.setLineWidth(1.1);
    doc.setLineCap("round");
    doc.setLineJoin("round");
    doc.lines([[2.8 * k, 2.8 * k], [5.2 * k, -6 * k]], x + 3.4 * k, top + 7.2 * k, [1, 1], "S", false);
    doc.setLineCap("butt");
    doc.setLineJoin("miter");
  }

  function newPage() {
    doc.addPage();
    drawPdfStripe(doc);
  }

  /* ----------------------------------------------------------- Campos en renglón ----------------------------------------------------------- */

  // Reparte palabras en renglones: el primero de `firstWidth` y los siguientes de `restWidth`
  function wrapWords(text, firstWidth, restWidth, size) {
    const lines = [];
    let current = "";
    text.split(" ").forEach((word) => {
      const width = lines.length ? restWidth : firstWidth;
      const candidate = current ? `${current} ${word}` : word;
      if (!current || measure(candidate, "normal", size) <= width) current = candidate;
      else {
        lines.push(current);
        current = word;
      }
    });
    if (current) lines.push(current);
    return lines;
  }

  // Dato sobre su línea: en una sola línea a 10, 9 u 8 pt; si no entra, en varios renglones de 9 pt. Los renglones
  // de más empiezan debajo de la etiqueta (la fila crece y lo que sigue baja).
  function segmentLines(value, labelX, x1, x2) {
    const width = x2 - x1 - 4;
    if (!value) return { size: 10, lines: [""] };
    const size = [10, 9, 8].find((candidate) => measure(value, "normal", candidate) <= width);
    if (size) return { size, lines: [value] };
    return { size: 9, lines: wrapWords(value, width, x2 - labelX - 4, 9) };
  }

  // Fila de campos "Etiqueta: ____": cada uno con su etiqueta, su tramo de línea y su dato. Devuelve el alto extra.
  function fieldRow(baseline, fields) {
    const prepared = fields.map((field) => ({ ...field, ...segmentLines(field.value, field.labelX, field.x1, field.x2) }));
    prepared.forEach((field) => {
      write(field.label, field.labelX, baseline, { style: "italic", size: 10, color: LABEL });
      field.lines.forEach((line, index) => {
        const lineBaseline = baseline + index * RULE_STEP;
        const x1 = index ? field.labelX : field.x1;
        hline(x1, field.x2, lineBaseline + 3.6);
        if (line) write(line, x1 + 2, lineBaseline, { size: field.size });
      });
    });
    return (Math.max(...prepared.map((field) => field.lines.length)) - 1) * RULE_STEP;
  }

  // Fila de casillas: etiqueta en la primera columna y opciones en las columnas del modelo
  const OPTION_X = [132, 220.5, 309, 420.5];
  function optionRow(baseline, label, options, isChecked) {
    write(label, X0, baseline, { style: "bolditalic", size: 10 });
    options.forEach((option, index) => {
      const x = OPTION_X[index];
      write(option.label, x, baseline, { style: "italic", size: 10, color: LABEL });
      drawBox(x + measure(option.label, "italic", 10) + 5.5, baseline - 7.15, isChecked(option.value));
    });
  }

  /* --------------------------------------------------------------- Hoja 1 --------------------------------------------------------------- */

  doc.setProperties({ title: SUBTITLE });
  drawPdfStripe(doc);

  // "ACTA N° ____ / AÑO ____   FOLIO N° ____": lo cargado va sobre cada línea
  write("ACTA N°", X0, 79.5, { style: "bold", size: 12 });
  write("/ AÑO", 197.5, 79.5, { style: "bold", size: 12, align: "right" });
  write("FOLIO N°", 311.5, 79.5, { style: "bold", size: 12, align: "right" });
  [
    [data.actaNumero, 109.5, 162],
    [data.actaAnio, 201, 242.2],
    [data.folioNumero, 315.8, 368.2],
  ].forEach(([value, x1, x2]) => {
    hline(x1, x2, 79.1);
    writeFitted(value, x1 + 2, x2 - x1 - 4, 77.3, [11, 10, 9, 8]);
  });

  write(TITLE, X0, 95.2, { style: "bold", size: 10.5 });
  write(SUBTITLE, X0, 111.7, { style: "italic", size: 10.5 });
  write("(1)", X0 + measure(SUBTITLE, "italic", 10.5) + 1, 107.5, { style: "bold", size: 7 });

  // `shift`: lo que bajó el contenido porque algún dato ocupó más de un renglón
  let shift = 0;
  shift += fieldRow(129.75, [
    { label: "Fecha del acta:", labelX: X0, x1: 129.8, x2: 291.8, value: data.fechaActa },
    { label: "Hora del acta:", labelX: 304.9, x1: 371.2, x2: X1, value: data.horaActa },
  ]);
  shift += fieldRow(152.25 + shift, [
    { label: "Eje:", labelX: X0, x1: 78.8, x2: 201.8, value: data.eje },
    { label: "Situación (apartado del Protocolo):", labelX: 215.2, x1: 373.5, x2: X1, value: data.situacion },
  ]);

  // Instrucciones para el Libro de Actas, con la barra a la izquierda
  const instructionsTop = 165.8 + shift;
  doc.setFillColor(...hexToRgb(LINE));
  doc.rect(X0, instructionsTop, 2.2, 87, "F");
  INSTRUCTIONS.forEach((line, index) => write(line, 66.8, instructionsTop + 11.95 + index * 12.8, { style: "italic", size: 9 }));
  [41.25, 53.95, 66.75, 80.25].forEach((offset, index) => {
    const baseline = instructionsTop + offset;
    write(`${index + 1}.`, 70.2, baseline, { style: "italic", size: 9 });
    const [bold, rest] = INSTRUCTION_STEPS[index];
    writeRuns([[bold, "bolditalic"], [rest, "italic"]], 80.2, baseline, 9);
  });

  write("Datos de la Institución Educativa:", X0, 274.45 + shift, { style: "bolditalic", size: 10 });
  shift += fieldRow(296.95 + shift, [
    { label: "Escuela N°:", labelX: X0, x1: 114, x2: 201.8, value: data.escuelaNumero },
    { label: "Nombre de la escuela:", labelX: 215.2, x1: 319.5, x2: X1, value: data.escuelaNombre },
  ]);

  optionRow(321.75 + shift, "Nivel", NIVELES, (value) => data.niveles.includes(value));
  const modalidadBaseline = 340.45 + shift;
  optionRow(
    modalidadBaseline,
    "Modalidad",
    MODALIDADES.filter((option) => option.value !== "otra"),
    (value) => value === data.modalidad
  );
  write("Otra:", 420.5, modalidadBaseline, { style: "italic", size: 10, color: LABEL });
  // Con texto cargado, la línea llega al margen para darle lugar
  hline(445.5, data.modalidadOtra ? X1 : 498, modalidadBaseline - 0.35);
  writeFitted(data.modalidadOtra, 447.5, X1 - 449.5, modalidadBaseline - 1.8, [9, 8, 7]);
  optionRow(359.95 + shift, "Turno", TURNOS, (value) => value === data.turno);
  optionRow(378.75 + shift, "Gestión", GESTIONES, (value) => value === data.gestion);

  shift += fieldRow(400.45 + shift, [
    { label: "Regional:", labelX: X0, x1: 103.5, x2: 210.8, value: data.regional },
    { label: "Secc. de Supervisión:", labelX: 221.2, x1: 322.5, x2: 375, value: data.seccionSupervision },
    { label: "Departamento:", labelX: 385.5, x1: 456, x2: X1, value: data.departamento },
  ]);

  write("Datos del hecho:", X0, 429.75 + shift, { style: "bolditalic", size: 10 });
  shift += fieldRow(452.25 + shift, [
    { label: "Fecha del hecho:", labelX: X0, x1: 138, x2: 291.8, value: data.fechaHecho },
    { label: "Hora del hecho:", labelX: 304.9, x1: 380.2, x2: X1, value: data.horaHecho },
  ]);
  shift += fieldRow(473.95 + shift, [{ label: "Lugar del hecho (aula, patio, baño, etc.):", labelX: X0, x1: 240.8, x2: X1, value: data.lugarHecho }]);

  write("Relato de lo ocurrido", X0, 493.45 + shift, { style: "bolditalic", size: 10, color: LABEL });
  write("Describir la situación.", X0, 507.05 + shift, { style: "italic", size: 9, color: MUTED });

  // Nota al pie de la hoja 1 (fija, abajo)
  hline(X0, 201.8, 742.15);
  FOOTNOTE.forEach((runs, index) => writeRuns(runs, X0, [752.3, 762.8, 772.5, 783][index], 7.5));

  // Relato y orientaciones: renglones del modelo (12 y 3); si el texto es más largo, siguen en otra hoja.
  // Si los datos de arriba ocuparon renglones de más, el relato en blanco pierde esos renglones para no partirse.
  let page = 1;
  let lineY = 525.4 + shift;
  const limit = () => (page === 1 ? PAGE1_LIMIT : PAGE_LIMIT);
  function ensureRoom(height) {
    if (lineY + height <= limit()) return;
    newPage();
    page += 1;
    lineY = CONT_TOP + 8;
  }
  function ruled(paragraphs, minLines) {
    setFont("normal", 10);
    const lines = paragraphs.flatMap((paragraph) => doc.splitTextToSize(paragraph, X1 - X0 - 4));
    while (lines.length < minLines) lines.push("");
    lines.forEach((line) => {
      ensureRoom(0);
      hline(X0, X1, lineY);
      if (line) write(line, X0 + 2, lineY - 3, { size: 10 });
      lineY += RULE_STEP;
    });
    lineY -= RULE_STEP;
  }
  const shiftedLines = Math.round(shift / RULE_STEP);
  ruled(data.relato, Math.max(4, 12 - shiftedLines));
  // "Orientaciones generales brindadas" viaja con al menos su primer renglón
  ensureRoom(16.05 + 16.95);
  write("Orientaciones generales brindadas", X0, lineY + 16.05, { style: "bolditalic", size: 10, color: LABEL });
  lineY += 16.05 + 16.95;
  ruled(data.orientaciones, 3);

  /* -------------------------------------------------------- Personas que constan --------------------------------------------------------- */

  newPage();
  let y = CONT_TOP;
  write("PERSONAS QUE CONSTAN EN EL ACTA", X0, y, { style: "bolditalic", size: 10 });

  // Fila de una tabla: alto según el dato más largo (cada celda se parte en renglones de 9 pt)
  function cellLines(text, width) {
    if (!text) return [""];
    setFont("normal", CELL.size);
    return doc.splitTextToSize(text, width - CELL.padding * 2);
  }

  function tableHeader(top, columns, headers, height, textOffset) {
    hline(columns[0], columns[columns.length - 1], top);
    hline(columns[0], columns[columns.length - 1], top + height);
    columns.slice(1, -1).forEach((x) => vline(x, top + LINE_WIDTH, top + height));
    headers.forEach((header, index) => write(header, columns[index] + CELL.padding, top + textOffset, { style: "bolditalic", size: 9 }));
    return top + height;
  }

  // Dibuja las filas y, si alguna no entra, sigue en otra hoja repitiendo el encabezado.
  // `onPageBreak(bottom)`: cierra lo propio de la hoja (recuadro punteado de pasos) antes de pasar a la siguiente.
  function drawTable({ top, columns, headers, headerHeight, headerTextOffset, rows, minRowHeight, firstBaseline, drawRow, onPageBreak }) {
    let rowTop = tableHeader(top, columns, headers, headerHeight, headerTextOffset);
    rows.forEach((row, index) => {
      const height = Math.max(minRowHeight, row.lineCount * CELL.lineHeight + (minRowHeight - CELL.lineHeight));
      if (rowTop + height > PAGE_LIMIT) {
        onPageBreak?.(rowTop);
        newPage();
        rowTop = tableHeader(CONT_TOP - 8, columns, headers, headerHeight, headerTextOffset);
      }
      drawRow(row, index, rowTop, rowTop + firstBaseline);
      hline(columns[0], columns[columns.length - 1], rowTop + height, GRID);
      columns.slice(1, -1).forEach((x) => vline(x, rowTop + LINE_WIDTH, rowTop + height));
      rowTop += height;
    });
    return rowTop;
  }

  const personas = [...data.personas];
  while (personas.length < FILAS_PERSONAS_MODELO) personas.push({ nombre: "", dni: "", cargo: "", rol: "" });
  const personaRows = personas.map((persona) => {
    const cells = [persona.nombre, persona.dni, persona.cargo, persona.rol].map((text, index) =>
      cellLines(text, PERSONAS_COLUMNS[index + 1] - PERSONAS_COLUMNS[index])
    );
    return { cells, lineCount: Math.max(...cells.map((lines) => lines.length)) };
  });
  y = drawTable({
    top: y + 7.85,
    columns: PERSONAS_COLUMNS,
    headers: PERSONAS_HEADERS,
    headerHeight: 21.8,
    headerTextOffset: 13.15,
    rows: personaRows,
    minRowHeight: 16.5,
    firstBaseline: 11.3,
    drawRow: (row, _index, _top, baseline) => {
      row.cells.forEach((lines, column) =>
        lines.forEach((line, lineIndex) => {
          if (line) write(line, PERSONAS_COLUMNS[column] + CELL.padding, baseline + lineIndex * CELL.lineHeight, { size: CELL.size });
        })
      );
    },
  });

  /* ---------------------------------------------------------- Pasos del protocolo ---------------------------------------------------------- */

  const pasos = [...data.pasos];
  // Filas en blanco hasta completar las del modelo: numeradas, como el original, a continuación del número más alto
  let siguiente = Math.max(pasos.length, ...pasos.map((paso) => Number.parseInt(paso.numero, 10) || 0)) + 1;
  while (pasos.length < FILAS_PASOS_MODELO) pasos.push({ numero: String(siguiente++), paso: "", cumplio: "", observaciones: "" });
  const pasoRows = pasos.map((paso) => {
    const texto = cellLines(paso.paso, PASOS_COLUMNS[2] - PASOS_COLUMNS[1]);
    const observaciones = cellLines(paso.observaciones, PASOS_COLUMNS[4] - PASOS_COLUMNS[3]);
    return { ...paso, texto, observacionesLines: observaciones, lineCount: Math.max(texto.length, observaciones.length) };
  });

  // Encabezado, ayuda y al menos dos filas juntos; si no entran, la sección empieza en otra hoja
  const pasosMinHeight = 22.05 + 7.55 + 22.85 + 21.75 + 2 * 15.75;
  if (y + pasosMinHeight > PAGE_LIMIT) {
    newPage();
    y = CONT_TOP - 22.05;
  }
  write("Pasos del protocolo:", X0, y + 22.05, { style: "bolditalic", size: 10 });
  let boxTop = y + 22.05 + 7.55;
  write(PASOS_HINT, 66.8, boxTop + 15.75, { style: "italic", size: 9, color: MUTED });
  const [col0, col1, col2, col3] = PASOS_COLUMNS;
  y = drawTable({
    top: boxTop + 22.85,
    columns: PASOS_COLUMNS,
    headers: PASOS_HEADERS,
    headerHeight: 21.75,
    headerTextOffset: 13.2,
    rows: pasoRows,
    minRowHeight: 15.75,
    firstBaseline: 10.15,
    drawRow: (row, _index, top, baseline) => {
      // N°: el número del paso en el protocolo (puede no ser 1..n en una rama); vacío en una fila agregada sin número
      if (row.numero) write(fitText(row.numero, col1 - col0 - 4, "italic", 9), (col0 + col1) / 2, baseline, { style: "italic", size: 9, align: "center" });
      row.texto.forEach((line, lineIndex) => {
        if (line) write(line, col1 + CELL.padding, baseline + lineIndex * CELL.lineHeight, { size: CELL.size });
      });
      write("Sí", col2 + 5.1, baseline, { style: "italic", size: 9 });
      drawBox(col2 + 20.3, top + 3, row.cumplio === "si");
      write("No", col2 + 36.5, baseline, { style: "italic", size: 9 });
      drawBox(col2 + 53.3, top + 3, row.cumplio === "no");
      row.observacionesLines.forEach((line, lineIndex) => {
        if (line) write(line, col3 + CELL.padding, baseline + lineIndex * CELL.lineHeight, { size: CELL.size });
      });
    },
    onPageBreak: (bottom) => {
      dashedRect(X0, boxTop, X1 - X0, bottom + 7.2 - boxTop);
      boxTop = CONT_TOP - 8 - 7.2;
    },
  });
  dashedRect(X0, boxTop, X1 - X0, y + 7.2 - boxTop);
  y += 7.2;

  // Recordatorio de GEI
  if (y + 6 + 23.2 > PAGE_LIMIT) {
    newPage();
    y = CONT_TOP - 20;
  }
  const noteTop = y + 6;
  doc.setFillColor(...hexToRgb(NOTE_BG));
  doc.roundedRect(X0, noteTop, X1 - X0, 23.2, 3, 3, "F");
  writeRuns(GEI_NOTE, 66, noteTop + 14.25, 9);
  y = noteTop + 23.2;

  /* ---------------------------------------------------------- Firmas y aclaraciones ---------------------------------------------------------- */

  // Bloque entero en una hoja: desde el título hasta el recuadro del sello
  let heading = y + 21.75;
  if (heading + 182 > PAGE_LIMIT) {
    newPage();
    heading = CONT_TOP;
  }
  write("Firmas y aclaraciones:", X0, heading, { style: "bolditalic", size: 10 });

  function drawSignature(image, x, lineY) {
    if (!image) return;
    try {
      const { width, height } = doc.getImageProperties(image);
      if (!width || !height) return;
      const scale = Math.min(SIGNATURE_MAX_WIDTH / width, SIGNATURE_MAX_HEIGHT / height, SIGNATURE_MAX_UPSCALE);
      doc.addImage(image, "PNG", x + 4, lineY - 1 - height * scale, width * scale, height * scale);
    } catch {}
  }

  // Campo de la grilla de firmas: etiqueta, línea hasta el borde de la columna y el dato achicado si hace falta
  function signatureField(label, value, x, baseline, lineStart) {
    write(label, x, baseline, { style: "italic", size: 10, color: LABEL });
    hline(x + lineStart, x + SIGNATURE_WIDTH, baseline + 3.35);
    writeFitted(value, x + lineStart + 2, SIGNATURE_WIDTH - lineStart - 4, baseline - 0.5);
  }

  function intervinienteBlock(persona, x, offset) {
    const lineY = heading + offset + 27.35;
    drawSignature(persona?.firma, x, lineY);
    hline(x, x + SIGNATURE_WIDTH, lineY);
    write("Firma interviniente", x, heading + offset + 39.05, { style: "bolditalic", size: 8.5 });
    signatureField("Aclaración:", persona?.aclaracion, x, heading + offset + 57, 54);
    signatureField("DNI:", persona?.dni, x, heading + offset + 75.7, 24.8);
  }

  const [p1, p2, p3, p4] = data.intervinientes;
  intervinienteBlock(p1, SIGNATURE_COLUMNS[0], 0);
  intervinienteBlock(p2, SIGNATURE_COLUMNS[1], 0);
  intervinienteBlock(p3, SIGNATURE_COLUMNS[2], 0);
  intervinienteBlock(p4, SIGNATURE_COLUMNS[0], 84);

  // Equipo directivo o autoridad a cargo
  const directivoX = SIGNATURE_COLUMNS[1];
  const directivoLine = heading + 84 + 27.35;
  drawSignature(data.directivo.firma, directivoX, directivoLine);
  hline(directivoX, directivoX + SIGNATURE_WIDTH, directivoLine);
  write("Firma del equipo directivo o", directivoX, heading + 84 + 39.05, { style: "bolditalic", size: 8.5 });
  write("autoridad a cargo", directivoX, heading + 84 + 51.05, { style: "bolditalic", size: 8.5 });
  signatureField("Aclaración:", data.directivo.aclaracion, directivoX, heading + 152.95, 54.3);
  signatureField("Cargo:", data.directivo.cargo, directivoX, heading + 172.5, 34.8);

  // Sello: recuadro en blanco para el sello de la escuela
  dashedRect(388.4, heading + 91.45, 151.7, 90.1);
  write("Sello de la institución", 464.25, heading + 138.8, { style: "italic", size: 9, color: SEAL_TEXT, align: "center" });

  /* ------------------------------------------------------------------ Pie ------------------------------------------------------------------ */

  const pages = doc.getNumberOfPages();
  for (let index = 1; index <= pages; index += 1) {
    doc.setPage(index);
    write(FOOTER_TEXT, 56.7, FOOTER_BASELINE, { style: "italic", size: 7, color: MUTED });
    const number = data.actaNumero ? fitText(data.actaNumero, 80, "italic", 7) : "______";
    write(`Acta N° ${number} · Página ${index} de ${pages}`, X1, FOOTER_BASELINE, { style: "italic", size: 7, color: MUTED, align: "right" });
  }
  return doc;
}
