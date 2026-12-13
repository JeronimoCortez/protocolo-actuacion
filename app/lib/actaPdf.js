import { jsPDF } from "jspdf";
import {
  LINE_FIELD,
  MARGIN_X,
  NAVY,
  PAGE_BOTTOM,
  PAGE_TOP,
  WHITE,
  drawPdfFooters,
  drawPdfStripe,
  formatIsoDate,
  hexToRgb,
  sanitizeSignature,
} from "./protocolPdf";
import { ESCOLARIDAD, HORARIO, MODALIDAD, NIVEL, ORGANISMOS, SEXO, SI_NO } from "../data/acta";

// Anexo I · Formulario de Acta – Ley N° 9054, con el estilo y el orden del original (app/data/anexos/Anexo_1.pdf).
// Ningún campo es obligatorio: lo que falta sale como línea en blanco y las casillas sin elegir, vacías, para
// completar a mano. No se agrega ninguna fecha ni número automático.

const KICKER = "ANEXO I";
const TITLE = "FORMULARIO DE ACTA – LEY N° 9054";
const SUBTITLE = "(Para ser completado por la institución o profesional que la realiza)";
const CLOSING = "El presente formulario deberá ser adjuntado al Acta labrada en la Institución.";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const BOX = 12;
// Interlineados: prosa, renglones con espacio para escribir a mano y firma
const PROSE = { size: 10.5, lineHeight: 16 };
const FORM = { size: 10.5, lineHeight: 20 };
const SIGNATURE_LINE = 32;
// Firma manuscrita sobre la línea: se achica para entrar y no se agranda más allá del tamaño real (0,75 pt por px)
const SIGNATURE_MAX_WIDTH = 170;
const SIGNATURE_MAX_HEIGHT = 50;
const SIGNATURE_MAX_UPSCALE = 0.75;
const SECTION_GAP = 12;
// Ancho de los campos sueltos (el original no los lleva hasta el margen derecho)
const FIELD_WIDTH = 400;
const SHORT_FIELD_WIDTH = 330;
// Casillas en grilla: columna de etiquetas, primera opción, separación entre opciones y posición de la casilla
const GRID_OPTION_X = 100;
const GRID_STEP = 110;
const GRID_BOX_OFFSET = 66;
const MIN_RELATO_LINES = 8;

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

// Texto multilínea: conserva los saltos de párrafo y limpia los espacios de cada uno
const cleanParagraphs = (value) =>
  String(value ?? "")
    .split(/\r?\n/)
    .map(clean)
    .filter(Boolean);

function joinDateTime(fecha, hora) {
  const date = formatIsoDate(fecha);
  const time = /^\d{2}:\d{2}/.test(String(hora || "")) ? `${String(hora).slice(0, 5)} h` : "";
  if (date && time) return `${date}, ${time}`;
  return date || time;
}

function prepareActa(form = {}) {
  const fecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(form.fechaActa || ""));
  return {
    dia: fecha ? String(Number(fecha[3])) : "",
    mes: fecha ? MESES[Number(fecha[2]) - 1] || "" : "",
    anio: fecha ? fecha[1] : "",
    actaNumero: clean(form.actaNumero),
    actaAnio: clean(form.actaAnio),
    nombreNna: clean(form.nombreNna),
    fechaNacimiento: formatIsoDate(form.fechaNacimiento),
    dni: clean(form.dni),
    sexo: form.sexo,
    nacionalidad: clean(form.nacionalidad),
    domicilio: clean(form.domicilio),
    localidadNna: clean(form.localidadNna),
    grupoFamiliar: clean(form.grupoFamiliar),
    escolaridad: form.escolaridad,
    nivel: form.nivel,
    nivelDetalle: clean(form.nivelDetalle),
    modalidad: form.modalidad,
    horario: form.horario,
    conocimientoNombre: clean(form.conocimientoNombre),
    conocimientoRelacion: clean(form.conocimientoRelacion),
    relato: cleanParagraphs(form.relato),
    relatoLugar: clean(form.relatoLugar),
    relatoFechaHora: joinDateTime(form.relatoFecha, form.relatoHora),
    relatoPresentes: clean(form.relatoPresentes),
    escuela: clean(form.escuela),
    director: clean(form.director),
    escuelaDireccion: clean(form.escuelaDireccion),
    escuelaLocalidad: clean(form.escuelaLocalidad),
    escuelaTelefono: clean(form.escuelaTelefono),
    escuelaMail: clean(form.escuelaMail),
    familiaAccion: form.familiaAccion,
    // El detalle solo vale si se respondió "Sí" (en el formulario se deshabilita con "No")
    familiaDetalle: form.familiaAccion === "si" ? cleanParagraphs(form.familiaDetalle) : [],
    organismos: Array.isArray(form.organismos) ? form.organismos : [],
    organismoOtro: Array.isArray(form.organismos) && form.organismos.includes("OTRAS") ? clean(form.organismoOtro) : "",
    organismoNombre: clean(form.organismoNombre),
    organismoFechaHora: joinDateTime(form.organismoFecha, form.organismoHora),
    firma: sanitizeSignature(form.firma),
    firmaAclaracion: clean(form.firmaAclaracion),
    firmaDni: clean(form.firmaDni),
    firmaDomicilio: clean(form.firmaDomicilio),
    firmaTelefono: clean(form.firmaTelefono),
  };
}

export function createActaPdf(form) {
  const data = prepareActa(form);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - MARGIN_X * 2;

  let y = PAGE_TOP;

  const setFill = (hex) => doc.setFillColor(...hexToRgb(hex));
  const setDraw = (hex) => doc.setDrawColor(...hexToRgb(hex));
  const setFont = (style, size) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
  };
  const measure = (text, style, size) => {
    setFont(style, size);
    return doc.getTextWidth(text);
  };

  function fitText(text, maxWidth, style, size) {
    if (!text || measure(text, style, size) <= maxWidth) return text;
    let cut = text;
    while (cut.length > 1 && measure(`${cut}…`, style, size) > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  function drawBox(x, top, checked) {
    doc.setLineWidth(0.8);
    setDraw(NAVY);
    setFill(checked ? NAVY : WHITE);
    doc.roundedRect(x, top, BOX, BOX, 1.5, 1.5, "FD");
    if (checked) {
      // Misma tilde que las casillas de la Hoja de ruta, a escala
      const k = BOX / 14;
      setDraw(WHITE);
      doc.setLineWidth(1.5);
      doc.setLineCap("round");
      doc.setLineJoin("round");
      doc.lines([[2.8 * k, 2.8 * k], [5.2 * k, -6 * k]], x + 3.4 * k, top + 7.2 * k, [1, 1], "S", false);
      doc.setLineCap("butt");
      doc.setLineJoin("miter");
    }
  }

  function drawFieldLine(x1, x2, baseline) {
    setDraw(LINE_FIELD);
    doc.setLineWidth(0.8);
    doc.line(x1, baseline + 3, x2, baseline + 3);
  }

  /* ------------------------------------------------------------- Texto en línea ------------------------------------------------------------- */

  // Piezas: palabras fijas, palabras de un dato cargado (subrayadas), líneas en blanco de ancho fijo,
  // líneas hasta el final del renglón, casillas y espacios entre opciones ("gap").
  const words = (text, style = "normal") => clean(text).split(" ").filter(Boolean).map((word) => ({ kind: "word", text: word, style }));
  const valueWords = (text) => words(text, "normal").map((piece) => ({ ...piece, kind: "value" }));
  const blank = (width) => ({ kind: "blank", width });
  const fill = (min = 60) => ({ kind: "fill", min });
  const box = (checked) => ({ kind: "box", checked: Boolean(checked) });
  // Dato cargado o, si falta, una línea en blanco del ancho indicado
  const valueOr = (value, width) => (value ? valueWords(value) : [blank(width)]);
  // Dato cargado seguido de la línea hasta el final del renglón, o la línea sola
  const valueFill = (value, min = 60) => (value ? [...valueWords(value), fill(0)] : [fill(min)]);

  const isText = (piece) => piece?.kind === "word" || piece?.kind === "value";
  function needsSpace(previous, piece) {
    if (!previous) return false;
    if (isText(piece) && /^[,.:;)\]”]/.test(piece.text)) return false;
    if (isText(previous) && /[(\[“]$/.test(previous.text)) return false;
    return true;
  }

  function flowRows(pieces, { x = MARGIN_X, width = contentWidth, size = PROSE.size, lineHeight = PROSE.lineHeight } = {}) {
    const lines = [[]];
    let cursor = 0;
    let previous = null;
    const newLine = () => {
      lines.push([]);
      cursor = 0;
      previous = null;
    };
    const current = () => lines[lines.length - 1];

    // Una palabra más ancha que el renglón se corta por caracteres
    const expand = (piece) => {
      if (!isText(piece) || measure(piece.text, piece.style, size) <= width) return [piece];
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
    };

    pieces.flatMap(expand).forEach((piece) => {
      // La casilla lleva un poco más de aire que un espacio para no pegarse a su etiqueta
      const space = needsSpace(previous, piece) ? (piece.kind === "box" ? 5 : measure(" ", isText(piece) ? piece.style : "normal", size)) : 0;

      if (piece.kind === "fill") {
        let start = cursor + (previous?.kind === "value" ? 0 : space);
        if (width - start < piece.min) {
          newLine();
          start = 0;
        }
        if (width - start > 8) current().push({ kind: "line", x1: start, x2: width });
        cursor = width;
        previous = piece;
        return;
      }

      const pieceWidth =
        piece.kind === "blank" || piece.kind === "gap" ? Math.min(piece.width, width) : piece.kind === "box" ? BOX : measure(piece.text, piece.style, size);
      let start = cursor + space;
      if (cursor > 0 && start + pieceWidth > width) {
        newLine();
        start = 0;
      }
      if (piece.kind === "word" || piece.kind === "value") current().push({ kind: "text", text: piece.text, style: piece.style, x: start });
      if (piece.kind === "value") {
        // Subrayado continuo entre palabras del mismo dato
        current().push({ kind: "line", x1: previous?.kind === "value" && cursor > 0 ? cursor : start, x2: start + pieceWidth });
      }
      if (piece.kind === "blank") current().push({ kind: "line", x1: start, x2: start + pieceWidth });
      if (piece.kind === "box") current().push({ kind: "box", checked: piece.checked, x: start });
      cursor = start + pieceWidth;
      previous = piece;
    });

    return lines
      .filter((ops, index) => ops.length || index === 0)
      .map((ops) => ({
        height: lineHeight,
        draw: (top) => {
          const baseline = top + (lineHeight - size) / 2 + size * 0.8;
          ops.forEach((op) => {
            if (op.kind === "line") drawFieldLine(x + op.x1, x + op.x2, baseline);
            else if (op.kind === "box") drawBox(x + op.x, baseline - BOX + 2, op.checked);
            else {
              setFont(op.style, size);
              doc.setTextColor(...hexToRgb(NAVY));
              doc.text(op.text, x + op.x, baseline);
            }
          });
        },
      }));
  }

  // Campo "Etiqueta: dato____" o "Etiqueta: ________"
  const fieldRows = (label, value, { width = FIELD_WIDTH, x = MARGIN_X, lineHeight = FORM.lineHeight, min = 60 } = {}) =>
    flowRows([...words(label, "italic"), ...valueFill(value, min)], { x, width, lineHeight });

  // Dos campos en el mismo renglón (cada uno con su columna)
  function sideBySide(left, right) {
    const count = Math.max(left.length, right.length);
    return Array.from({ length: count }, (_, index) => {
      const a = left[index];
      const b = right[index];
      return {
        height: Math.max(a?.height ?? 0, b?.height ?? 0),
        draw: (top) => {
          a?.draw(top);
          b?.draw(top);
        },
      };
    });
  }

  // Renglones para texto largo: el dato va sobre líneas y se completan renglones vacíos hasta `minLines`
  function ruledRows(paragraphs, { minLines = 0, x = MARGIN_X, width = contentWidth, style = "normal" } = {}) {
    const size = PROSE.size;
    const lineHeight = FORM.lineHeight;
    setFont(style, size);
    const lines = paragraphs.flatMap((paragraph) => doc.splitTextToSize(paragraph, width));
    while (lines.length < minLines) lines.push("");
    return lines.map((line) => ({
      height: lineHeight,
      draw: (top) => {
        const baseline = top + (lineHeight - size) / 2 + size * 0.8;
        if (line) {
          setFont(style, size);
          doc.setTextColor(...hexToRgb(NAVY));
          doc.text(line, x, baseline);
        }
        drawFieldLine(x, x + width, baseline);
      },
    }));
  }

  // Fila de casillas alineadas en columnas (Escolaridad, Nivel, etc.)
  function gridRow(label, options, selected, extra = "") {
    const lineHeight = FORM.lineHeight;
    return {
      height: lineHeight,
      draw: (top) => {
        const baseline = top + (lineHeight - FORM.size) / 2 + FORM.size * 0.8;
        doc.setTextColor(...hexToRgb(NAVY));
        setFont("bolditalic", FORM.size);
        doc.text(label, MARGIN_X, baseline);
        options.forEach((option, index) => {
          const x = MARGIN_X + GRID_OPTION_X + index * GRID_STEP;
          if (option.label) {
            setFont("italic", FORM.size);
            doc.setTextColor(...hexToRgb(NAVY));
            doc.text(option.label, x, baseline);
          }
          drawBox(x + GRID_BOX_OFFSET, baseline - BOX + 2, option.value && option.value === selected);
        });
        if (extra) {
          const x = MARGIN_X + GRID_OPTION_X + 2 * GRID_STEP + GRID_BOX_OFFSET + BOX + 10;
          const maxWidth = MARGIN_X + contentWidth - x;
          setFont("normal", FORM.size);
          doc.setTextColor(...hexToRgb(NAVY));
          doc.text(fitText(extra, maxWidth - 2, "normal", FORM.size), x, baseline);
          drawFieldLine(x, x + maxWidth, baseline);
        }
      },
    };
  }

  // Opciones en línea con más aire entre sí: "SI ☐   NO ☐", "ETI ☐   PPMI ☐ …"
  function inlineOptions(options, isChecked, step) {
    return options.flatMap((option, index) => {
      const pieces = [...words(option.label, "italic"), box(isChecked(option.value))];
      if (index < options.length - 1) pieces.push({ kind: "gap", width: step });
      return pieces;
    });
  }

  // "Firma del denunciante: ____" con la firma dibujada sobre la línea, si se cargó
  function signatureRow() {
    const label = "Firma del denunciante:";
    let image = null;
    if (data.firma) {
      try {
        const { width, height } = doc.getImageProperties(data.firma);
        const scale = Math.min(SIGNATURE_MAX_WIDTH / width, SIGNATURE_MAX_HEIGHT / height, SIGNATURE_MAX_UPSCALE);
        if (width && height) image = { width: width * scale, height: height * scale };
      } catch {}
    }
    const height = Math.max(SIGNATURE_LINE, image ? image.height + 14 : 0);
    return {
      height,
      draw: (top) => {
        const baseline = top + height - 8;
        setFont("italic", FORM.size);
        doc.setTextColor(...hexToRgb(NAVY));
        doc.text(label, MARGIN_X, baseline);
        const lineStart = MARGIN_X + measure(label, "italic", FORM.size) + 4;
        drawFieldLine(lineStart, MARGIN_X + SHORT_FIELD_WIDTH, baseline);
        if (image) {
          try {
            doc.addImage(data.firma, "PNG", lineStart + 6, baseline + 1 - image.height, image.width, image.height);
          } catch {}
        }
      },
    };
  }

  const spacer = (height) => ({ height, spacer: true, draw: () => {} });
  const heading = (text) => flowRows(words(text, "bolditalic"), { lineHeight: 18 });

  /* -------------------------------------------------------------- Paginación -------------------------------------------------------------- */

  function newPage() {
    doc.addPage();
    drawPdfStripe(doc);
    y = PAGE_TOP;
  }

  function drawRows(rows) {
    rows.forEach((row) => {
      row.draw(y);
      y += row.height;
    });
  }

  // Cada sección se mantiene entera en una hoja. Las que pueden fluir (relato, actuación con la familia)
  // se cortan dejando al menos `minFirst` renglones antes y 2 después del corte.
  function place(rows, { minFirst = Infinity } = {}) {
    let pending = rows;
    let first = true;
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
      const needed = first ? Math.min(minFirst, pending.length) : 1;
      if (y > PAGE_TOP && fit < needed) {
        newPage();
        continue;
      }
      drawRows(pending.slice(0, Math.max(fit, 1)));
      pending = pending.slice(Math.max(fit, 1));
      newPage();
      first = false;
    }
  }

  /* ---------------------------------------------------------------- Documento ---------------------------------------------------------------- */

  doc.setProperties({ title: "Anexo I · Formulario de Acta – Ley N° 9054" });
  drawPdfStripe(doc);
  // "ACTA N° ____ / ____" arriba del título: lo cargado o las líneas para completar a mano
  flowRows([...words("ACTA N°", "bold"), ...valueOr(data.actaNumero, 60), ...words("/", "bold"), ...valueOr(data.actaAnio, 40)], {
    size: 10.5,
    lineHeight: 16,
  })[0].draw(58);
  y = 96;
  doc.setTextColor(...hexToRgb(NAVY));
  setFont("bold", 12.5);
  doc.text(KICKER, MARGIN_X, y);
  doc.text(TITLE, MARGIN_X, y + 16);
  setFont("italic", 10);
  doc.text(SUBTITLE, MARGIN_X, y + 31);
  y += 50;

  // 1. Apertura del acta
  place(
    flowRows(
      [
        ...words("A los"),
        ...valueOr(data.dia, 30),
        ...words("días del mes"),
        ...valueOr(data.mes, 90),
        ...words("de"),
        ...valueOr(data.anio, 50),
        ...words(
          "me presento ante el/la Asesor/a de Niños, Niñas, Adolescentes y Personas con Capacidad Restringida con el objeto de informar sobre la posible comisión del delito de violencia/abuso sexual contra el niño/a"
        ),
        ...(data.nombreNna ? valueFill(data.nombreNna, 0) : [fill(140), ...words("(nombre y apellido)"), blank(180)]),
      ],
      { lineHeight: 19 }
    )
  );

  // 2. Datos del niño, niña o adolescente
  place([
    spacer(SECTION_GAP),
    ...flowRows(
      [
        ...words("Fecha de nacimiento:", "italic"),
        ...valueOr(data.fechaNacimiento, 70),
        ...words("D.N.I. N°:", "italic"),
        ...valueOr(data.dni, 80),
        ...words("Sexo:", "italic"),
        ...inlineOptions(SEXO, (value) => value === data.sexo, 6),
      ],
      { lineHeight: FORM.lineHeight }
    ),
    ...fieldRows("Nacionalidad:", data.nacionalidad, { width: 240 }),
    ...fieldRows("Domicilio del niño/niña/adolescente:", data.domicilio),
    ...fieldRows("Localidad:", data.localidadNna),
    ...fieldRows("Grupo Familiar Conviviente:", data.grupoFamiliar),
    ...(data.grupoFamiliar ? [] : ruledRows([], { minLines: 1, width: FIELD_WIDTH })),
  ]);

  // 3. Escolaridad
  place([
    spacer(SECTION_GAP),
    gridRow("Escolaridad", ESCOLARIDAD, data.escolaridad),
    gridRow("Nivel", NIVEL, data.nivel, data.nivelDetalle),
    gridRow("Modalidad", [...MODALIDAD, { value: "", label: "" }], data.modalidad),
    gridRow("Horario", HORARIO, data.horario),
  ]);

  // 4. Datos de quién toma conocimiento del hecho
  place([
    spacer(SECTION_GAP),
    ...heading("Datos de quién toma conocimiento del hecho:"),
    ...fieldRows("Nombre y Apellido:", data.conocimientoNombre),
    ...fieldRows("Relación con el NNA:", data.conocimientoRelacion),
  ]);

  // 5. Relato: el párrafo de presentación viaja con los primeros renglones y el relato fluye a otra hoja si es largo
  const relatoRows = data.relato.length
    ? ruledRows([`“${data.relato[0]}`, ...data.relato.slice(1)].map((paragraph, index, all) => (index === all.length - 1 ? `${paragraph}”` : paragraph)), {
        minLines: 2,
      })
    : [...flowRows(words("“[Transcribir textualmente el relato]", "italic")), ...ruledRows([], { minLines: MIN_RELATO_LINES })];
  const introRows = flowRows([
    ...words("He tomado conocimiento de los hechos que posiblemente constituyen un delito penal en mi calidad de"),
    ...valueOr(data.conocimientoRelacion, 150),
    ...words(", a partir del relato espontáneo realizado por el niño/a quién manifestó en forma libre lo siguiente:"),
  ]);
  place([spacer(SECTION_GAP), ...introRows, spacer(6), ...relatoRows], { minFirst: introRows.length + 4 });

  // 6. Dónde, cuándo y frente a quién
  place([
    spacer(10),
    ...flowRows(
      [
        ...words("Lo antes dicho fue expresado en", "italic"),
        ...valueOr(data.relatoLugar, 140),
        ...words("el día", "italic"),
        ...valueOr(data.relatoFechaHora, 110),
        ...words("frente a", "italic"),
        ...(data.relatoPresentes ? [...valueWords(data.relatoPresentes), ...words(".", "italic")] : [fill(80)]),
      ],
      { lineHeight: FORM.lineHeight }
    ),
    ...(data.relatoPresentes ? [] : ruledRows([], { minLines: 1 })),
  ]);

  // 7. Pedido y aclaración
  place([
    spacer(SECTION_GAP + 4),
    ...flowRows(
      words(
        "Por lo expuesto solicito se arbitren los medios para instar la acción que corresponda en relación a la presente y se adopten las medidas de urgencia que estime."
      )
    ),
    spacer(10),
    ...flowRows([
      ...words("ACLARACIÓN", "bolditalic"),
      ...words(
        ": Si es un adulto el que manifiesta los hechos (madre, padre, pariente cercano, etc.) deberá ser esa persona quien acuda a la Fiscalía a realizar la denuncia.",
        "italic"
      ),
    ]),
  ]);

  // 8. Datos de la Institución Educativa
  place([
    spacer(SECTION_GAP),
    ...heading("Datos de la Institución Educativa:"),
    ...fieldRows("Escuela:", data.escuela),
    ...fieldRows("Director a cargo:", data.director),
    ...fieldRows("Dirección de la escuela:", data.escuelaDireccion),
    ...sideBySide(
      fieldRows("Localidad:", data.escuelaLocalidad, { width: 190 }),
      fieldRows("Teléfono:", data.escuelaTelefono, { x: MARGIN_X + 205, width: 195 })
    ),
    ...fieldRows("Mail de la escuela:", data.escuelaMail),
  ]);

  // 9. Actuación con la Familia
  const familiaRows = ruledRows(data.familiaDetalle, { minLines: data.familiaDetalle.length ? 2 : 3 });
  const familiaHead = [
    spacer(SECTION_GAP),
    ...heading("Actuación con la Familia:"),
    ...flowRows(words("¿Se realizó alguna acción con la familia en relación con las situaciones observadas?", "italic")),
    ...flowRows(inlineOptions(SI_NO, (value) => value === data.familiaAccion, 30), { lineHeight: FORM.lineHeight }),
    ...flowRows(words("En caso afirmativo: especifique lugar y fecha, quienes participaron, describa las acciones realizadas:", "italic")),
  ];
  place([...familiaHead, ...familiaRows], { minFirst: familiaHead.length + 2 });

  // 10. Intervención a organismos
  place([
    spacer(SECTION_GAP),
    ...heading("Intervención a organismos:"),
    ...heading("Se le dio intervención a:"),
    ...flowRows(
      [
        ...inlineOptions(ORGANISMOS, (value) => data.organismos.includes(value), 40),
        ...words("Especificar:", "italic"),
        ...valueFill(data.organismoOtro, 60),
      ],
      { lineHeight: FORM.lineHeight }
    ),
    spacer(4),
    ...flowRows([...words("Nombre de quien intervino en el organismo:", "bolditalic"), ...valueFill(data.organismoNombre, 80)], {
      lineHeight: FORM.lineHeight,
    }),
    ...fieldRows("Fecha y hora:", data.organismoFechaHora, { width: SHORT_FIELD_WIDTH }),
  ]);

  // 11. Quien firma: sin firma cargada, la línea queda en blanco para firmar a mano
  place([
    spacer(SECTION_GAP),
    signatureRow(),
    ...fieldRows("Aclaración:", data.firmaAclaracion, { width: SHORT_FIELD_WIDTH }),
    ...fieldRows("DNI:", data.firmaDni, { width: SHORT_FIELD_WIDTH }),
    ...fieldRows("Domicilio Laboral:", data.firmaDomicilio, { width: SHORT_FIELD_WIDTH }),
    ...fieldRows("Teléfono:", data.firmaTelefono, { width: SHORT_FIELD_WIDTH }),
    spacer(SECTION_GAP + 4),
    ...flowRows(words(CLOSING, "bolditalic")),
  ]);

  // Pie: "Acta N° ____ · Página X de Y" y, debajo, el texto del protocolo
  drawPdfFooters(doc, {
    drawFirstLine: (page, pages, baseline) => {
      const label = "Acta N°";
      const pageLabel = `· Página ${page} de ${pages}`;
      setFont("italic", 8.5);
      doc.text(label, MARGIN_X, baseline);
      let x = MARGIN_X + measure(`${label} `, "italic", 8.5);
      if (data.actaNumero) {
        setFont("normal", 8.5);
        const number = fitText(data.actaNumero, 120, "normal", 8.5);
        doc.text(number, x, baseline);
        x += measure(number, "normal", 8.5);
      } else {
        drawFieldLine(x, x + 50, baseline - 1);
        x += 50;
      }
      setFont("italic", 8.5);
      doc.text(pageLabel, x + measure(" ", "italic", 8.5), baseline);
    },
  });
  return doc;
}
