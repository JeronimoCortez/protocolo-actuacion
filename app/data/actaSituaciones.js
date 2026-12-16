// Acta para registro de situaciones emergentes: textos de la solapa Acta, opciones del formulario y apartados que
// usan el Anexo I. Los textos fijos del PDF están en lib/actaSituacionesPdf.js, copiados del modelo
// (app/data/acta/Acta_Protocolo_Modelo.pdf), salvo las instrucciones del Libro de Actas (ACTA_LIBRO).

// Texto introductorio de la solapa Acta (app/acta/page.jsx)
export const ACTA_SITUACIONES_INTRO = {
  titulo: "Acta de situaciones emergentes",
  parrafo:
    "Se propone el presente modelo de acta para dejar asentadas las situaciones emergentes abordadas en el Protocolo que no se registran en el Acta del Anexo I (Formulario de Acta – Ley N° 9054). Comprende los siguientes ejes:",
  ejes: [
    "Eje 1: Violencias (excepto los apartados 1.3.1, 1.4.1 y 1.12)",
    "Eje 2: Consumos problemáticos",
    "Eje 3: Suicidio, autolesiones e ideación",
    "Eje 4: Trabajo infantil",
    "Eje 5: Ausentismo",
    "Eje 6: Desconocimiento de paradero",
    "Eje 7: Retraso en el retiro de estudiantes",
    "Eje 8: Crisis emocional",
    "Eje 9: Fallecimiento de estudiante o personal de la institución",
    "Eje 10: Armas, explosivos e incidente por conflicto externo",
  ],
  notaAnexo:
    "Los apartados 1.3.1 (abuso sexual intrafamiliar o del entorno cercano), 1.4.1 (violencia intrafamiliar o del entorno cercano) y 1.12 (embarazo en menores de 13 años) se registran en el Acta del Anexo I.",
  notaParadero:
    "En los casos de averiguación de paradero, esta acta se complementa con el Informe de Averiguación de Paradero, que se envía al Equipo Técnico Central de la DAE.",
  enlace: {
    texto: "Para confeccionar acta online ir a:",
    label: "Protocolos",
    href: "/protocolos",
    ayuda: "Elegí el procedimiento: el botón “Confeccionar acta” está en la tarjeta del acta, junto al avance de los pasos.",
  },
};

// PDF del modelo en blanco, servido por /api/descargas (mismo patrón que los anexos)
export const ACTA_MODELO = {
  id: "acta-modelo",
  etiqueta: "Acta",
  titulo: "Acta para registro de situaciones emergentes",
  descripcion:
    "Modelo vigente para dejar asentada la situación emergente en la escuela. Puede remitirse por vía jerárquica e incorporarse al Libro de Actas de la institución.",
  paginas: 2,
  accent: "var(--ds-stripe-5)",
  href: "/api/descargas?ref=acta/Acta_Protocolo_Modelo.pdf&format=pdf&filename=Acta_Protocolo_Modelo",
  archivo: "Acta_Protocolo_Modelo.pdf",
  portada: "/portada-acta.png",
};

export const ACTA_SITUACIONES_FILENAME = "Acta-Situaciones-Emergentes.pdf";

// Instrucciones del modelo para incorporar el acta al Libro de Actas (texto fijo del PDF).
// Cada paso: [palabra en negrita, resto].
export const ACTA_LIBRO = {
  intro: [
    "Esta acta registra el emergente en la escuela y puede remitirse por vía jerárquica. También tiene validez para",
    "incorporarse al Libro de Actas de la institución. Para incorporarla al libro:",
  ],
  pasos: [
    ["Imprimir", " el acta."],
    ["Pegarla", " en el Libro de Actas con adhesivo vinílico (cola vinílica), de modo que no pueda despegarse."],
    ["Colocar", " el sello oficial de la escuela en los cuatro bordes, de forma que abarque el acta y la hoja del libro."],
    ["Firmar", " con firma cruzada de la autoridad escolar, también entre el acta y la hoja del libro."],
  ],
};

// Apartados que se registran en el Acta del Anexo I: en estos procedimientos no se muestra "Confeccionar acta".
// Código del procedimiento abierto (ver `apartadoDelProcedimiento`): número del subeje o categoría y, en 1.4.1, la
// letra de la rama. Solo la rama a) de 1.4.1 va al Anexo I (nota al pie del modelo); la b) usa esta acta.
export const APARTADOS_ANEXO_I = ["1.3.1", "1.4.1 a", "1.12"];

// Código y texto de "Situación (apartado del Protocolo)" del procedimiento abierto en Protocolos.
// `subeje` es el subeje normalizado (en los ejes sin subejes es virtual: `_virtual`), `categoria` y `subcategoria`
// los nodos elegidos debajo (o null). Ej.: { codigo: "1.4.1 b", etiqueta: "1.4.1 b)", nombre: "Intrafamiliar … – Cuando …",
// situacion: "1.4.1 b) – Intrafamiliar … – Cuando …" }
export function apartadoDelProcedimiento({ eje, subeje, categoria = null, subcategoria = null }) {
  const nodos = [subeje?._virtual ? null : subeje, categoria, subcategoria].filter(Boolean);
  const numerados = nodos.filter((nodo) => String(nodo.numero ?? "").trim());
  const ultimoNumerado = numerados[numerados.length - 1] ?? null;
  const base = String(ultimoNumerado?.numero ?? eje?.numero ?? "").trim();
  const letra = String(subcategoria?.letra ?? "").trim();
  const codigo = letra ? `${base} ${letra}` : base;

  // Nombre: desde el último nodo numerado hacia abajo (rama con letra, "Dentro de la escuela", etc.)
  const desde = ultimoNumerado ? nodos.indexOf(ultimoNumerado) : 0;
  const nombres = nodos
    .slice(desde)
    .map((nodo) => String(nodo.nombre ?? "").trim())
    .filter(Boolean);
  if (!nombres.length && eje?.nombre) nombres.push(String(eje.nombre).trim());
  const etiqueta = letra ? `${base} ${letra})` : base;
  return { codigo, etiqueta, nombre: nombres.join(" – "), situacion: [etiqueta, ...nombres].filter(Boolean).join(" – ") };
}

export const muestraActaSituaciones = (codigo) => Boolean(codigo) && !APARTADOS_ANEXO_I.includes(codigo);

// Casillas: `value` es lo que guarda el formulario, `label` lo que se imprime junto a la casilla
export const NIVELES = [
  { value: "inicial", label: "Inicial" },
  { value: "primaria", label: "Primaria" },
  { value: "secundaria", label: "Secundaria" },
];
// "Otra" no lleva casilla en el modelo: se imprime el texto en su línea
export const MODALIDADES = [
  { value: "comun", label: "Común" },
  { value: "especial", label: "Especial" },
  { value: "jovenesAdultos", label: "Jóvenes y Adultos" },
  { value: "otra", label: "Otra" },
];
export const TURNOS = [
  { value: "manana", label: "Mañana" },
  { value: "tarde", label: "Tarde" },
  { value: "vespertino", label: "Vespertino" },
  { value: "noche", label: "Noche" },
];
export const GESTIONES = [
  { value: "estatal", label: "Estatal" },
  { value: "privada", label: "Privada" },
];
export const CUMPLIO = [
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
];

// Filas del modelo: el PDF dibuja al menos estas; si se cargan más, la tabla crece (y suma páginas si hace falta)
export const FILAS_PERSONAS_MODELO = 6;
export const FILAS_PASOS_MODELO = 12;
// Casilleros "Firma interviniente" del modelo (además de la firma del equipo directivo)
export const CANTIDAD_INTERVINIENTES = 4;

export const personaVacia = () => ({ nombre: "", dni: "", cargo: "", rol: "" });
// `numero`: número del paso en el protocolo (columna N°); `paso`: texto del paso
export const pasoVacio = (paso = "", numero = "") => ({ numero, paso, cumplio: "", observaciones: "" });
const intervinienteVacio = () => ({ aclaracion: "", dni: "", firma: null });

const limpiar = (texto) => String(texto ?? "").replace(/\s+/g, " ").trim();
// Acciones en un renglón: "a; b; c." (sin el punto final de cada una)
const unirAcciones = (acciones) =>
  `${(Array.isArray(acciones) ? acciones : []).map((accion) => limpiar(accion).replace(/[.;]+$/, "")).filter(Boolean).join("; ")}.`;

// Texto de un paso del protocolo para la columna "Paso establecido", como se ve en pantalla: la descripción, sus
// acciones y, si el paso tiene condiciones, la elegida (`condicion`: { titulo, acciones }). Los pasos y condiciones con
// comunicado editable no suman sus acciones: son el texto del comunicado, que en pantalla se completa aparte.
export function textoDelPaso(step, condicion = null) {
  let texto = limpiar(step?.descripcion);
  const acciones = step?.comunicado ? [] : step?.acciones;
  if (Array.isArray(acciones) && acciones.some((accion) => limpiar(accion))) {
    texto = `${texto}${texto.endsWith(":") ? " " : texto ? " Acciones: " : ""}${unirAcciones(acciones)}`;
  }
  if (condicion?.titulo) {
    const accionesCondicion = condicion.acciones?.some((accion) => limpiar(accion)) ? ` ${unirAcciones(condicion.acciones)}` : "";
    texto = `${texto} ${limpiar(condicion.titulo)}:${accionesCondicion}`.trim();
  }
  return texto;
}

// Estado vacío del formulario: ningún campo es obligatorio y nada se completa solo (ni número, ni fecha, ni hora).
// Eje, situación y pasos los fija el procedimiento abierto; de cada paso solo se marca si se cumplió.
export const actaSituacionesVacia = () => ({
  // Encabezado: el número de acta lo escribe quien la completa; la app nunca lo genera, sugiere ni incrementa
  actaNumero: "",
  actaAnio: "",
  folioNumero: "",
  fechaActa: "",
  horaActa: "",
  eje: "",
  situacion: "",
  // Datos de la institución educativa
  escuelaNumero: "",
  escuelaNombre: "",
  niveles: [],
  modalidad: "",
  modalidadOtra: "",
  turno: "",
  gestion: "",
  regional: "",
  seccionSupervision: "",
  departamento: "",
  // Datos del hecho
  fechaHecho: "",
  horaHecho: "",
  lugarHecho: "",
  relato: "",
  orientaciones: "",
  // Tablas
  personas: [personaVacia()],
  pasos: [pasoVacio()],
  // Firmas manuscritas (PNG en dataURL): solo en memoria mientras el formulario está abierto. El sello va a mano.
  intervinientes: Array.from({ length: CANTIDAD_INTERVINIENTES }, intervinienteVacio),
  directivo: { aclaracion: "", cargo: "", firma: null },
});
