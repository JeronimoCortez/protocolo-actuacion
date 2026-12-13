// Informe por Averiguación de Paradero: variantes por protocolo, textos de ayuda de la app y opciones del formulario.
// Los textos fijos del PDF están en lib/paraderoPdf.js, copiados de los originales (app/data/comunicados/).

export const PARADERO_EMAIL = "dge-daeequipotecnico@mendoza.edu.ar";

// Acciones de la sección 2 que comparten las tres variantes (cada una suma sus dos filas propias al final)
const ACCIONES_BASE = [
  { id: "visita", label: "Visita al domicilio" },
  { id: "redComunitaria", label: "Contacto con la red comunitaria (centro de salud, polideportivo, policía)" },
  { id: "traslado", label: "Constatación de que la ausencia NO es por traslado familiar" },
];

// Una variante por paso que pide el informe. `archivo` es el PDF en blanco que adjunta ese paso (misma ruta que en
// el JSON del eje): así el paso, el formulario y el PDF en blanco no pueden quedar desparejos.
// `aviso`: frase del paso del protocolo que indica cuándo se confecciona el informe (texto de data/ejes).
export const PARADERO_VARIANTES = [
  {
    id: "5.1",
    eje: 5,
    color: "#1278B8",
    textColor: "#FFFFFF",
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 5 · AUSENTISMO",
    subtitulo: "Niño, Niña o Adolescente (NNA) ausente de la Institución Educativa · Protocolo 5.1 Ausentismo en estudiantes",
    aviso:
      "Si, agotados los pasos anteriores, se desconoce el paradero del menor (no tratándose de una mudanza familiar), se deberá llamar al 911 para realizar la denuncia por averiguación de paradero.",
    acciones: [
      ...ACCIONES_BASE,
      { id: "redFamiliar", label: "Contacto con la red familiar" },
      { id: "gei", label: "Verificación en GEI de matriculación activa en otra institución" },
    ],
    archivo: "./comunicados/Informe_Averiguacion_de_Paradero_Eje5_5.1.pdf",
    filename: "Informe-Averiguacion-de-Paradero-Eje5-5.1.pdf",
  },
  {
    id: "6.1",
    eje: 6,
    color: "#14B4D7",
    textColor: "#212651",
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 6 · DESCONOCIMIENTO DE PARADERO",
    subtitulo: "Niño, Niña o Adolescente (NNA) ausente de la Institución Educativa · Protocolo 6.1 Fuera del horario escolar",
    aviso:
      "Si la familia se niega o NO envía a la escuela la denuncia de forma inmediata, el equipo directivo debe llamar al 911 para realizar la denuncia por averiguación de paradero.",
    acciones: [
      ...ACCIONES_BASE,
      { id: "redFamiliar", label: "Contacto con la red familiar y familia extendida" },
      { id: "gei", label: "Verificación en GEI de matriculación activa o movimientos en otra institución" },
    ],
    archivo: "./comunicados/Informe_Averiguacion_de_Paradero_Eje6_6.1.pdf",
    filename: "Informe-Averiguacion-de-Paradero-Eje6-6.1.pdf",
  },
  {
    id: "6.2",
    eje: 6,
    color: "#14B4D7",
    textColor: "#212651",
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 6 · DESCONOCIMIENTO DE PARADERO",
    subtitulo: "Niño, Niña o Adolescente (NNA) ausente de la Institución Educativa · Protocolo 6.2 Dentro del horario escolar",
    aviso:
      "Si se desconoce el paradero (desaparición presunta). Agotados los pasos previos, la escuela debe llamar al 911 para realizar la denuncia por averiguación de paradero.",
    acciones: [
      ...ACCIONES_BASE,
      { id: "espacios", label: "Revisión de los espacios físicos de la escuela" },
      { id: "familia", label: "Contacto con la familia o representante legal" },
    ],
    archivo: "./comunicados/Informe_Averiguacion_de_Paradero_Eje6_6.2.pdf",
    filename: "Informe-Averiguacion-de-Paradero-Eje6-6.2.pdf",
  },
];

// Variante del paso según el PDF que adjunta (su `archivo`)
export function getParaderoVariante(archivo) {
  const ref = String(archivo ?? "").replace(/^\.\/+/, "");
  return PARADERO_VARIANTES.find((variante) => variante.archivo.replace(/^\.\/+/, "") === ref) ?? null;
}

// PDF en blanco de la variante, servido por /api/descargas con su nombre de archivo original
export const paraderoBlankHref = (variante) => `/api/descargas?ref=${encodeURIComponent(variante.archivo)}`;

// Texto común de la tarjeta de aviso del formulario (del paso del protocolo)
export const PARADERO_AVISO_COMUN = `Se confecciona el Informe de Averiguación de Paradero dejando registro de la denuncia realizada al 911 (número de incidente asignado) y se envía por mail al Equipo Técnico Central de la DAE: ${PARADERO_EMAIL}.`;

// Casillas: `value` es lo que guarda el formulario, `label` lo que se imprime junto a la casilla.
// `detailKey`: campo de detalle que acompaña a la casilla (se pide solo si está tildada).
export const COMO_SE_VIO = [
  { value: "solo", label: "Solo/a" },
  {
    value: "acompanado",
    label: "Con otras personas (especificar vínculo o relación si se conociera):",
    formLabel: "Con otras personas",
    detailKey: "acompanadoDetalle",
    detailLabel: "Vínculo o relación (si se conociera)",
  },
  {
    value: "vehiculo",
    label: "En vehículo (especificar marca, color, patente si se tuvieran estos datos):",
    formLabel: "En vehículo",
    detailKey: "vehiculoDetalle",
    detailLabel: "Marca, color, patente (si se tuvieran estos datos)",
  },
  {
    value: "transporte",
    label: "En transporte público (especificar línea):",
    formLabel: "En transporte público",
    detailKey: "transporteDetalle",
    detailLabel: "Línea",
  },
  { value: "desconoce", label: "Se desconoce" },
];

export const LUGARES_FRECUENTES = [
  { value: "familiar", label: "Casa de familiar:", formLabel: "Casa de familiar", detailKey: "lugarFamiliar" },
  { value: "referente", label: "Referente afectivo:", formLabel: "Referente afectivo", detailKey: "lugarReferente" },
  { value: "pareja", label: "Pareja:", formLabel: "Pareja", detailKey: "lugarPareja" },
  { value: "amigos", label: "Amigos:", formLabel: "Amigos", detailKey: "lugarAmigos" },
  { value: "club", label: "Club:", formLabel: "Club", detailKey: "lugarClub" },
  { value: "otros", label: "Otros espacios:", formLabel: "Otros espacios", detailKey: "lugarOtros" },
];

export const REDES_SOCIALES = [
  { key: "instagram", label: "Instagram" },
  { key: "tiktok", label: "TikTok" },
  { key: "facebook", label: "Facebook" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "x", label: "X" },
  { key: "redOtra", label: "Otro" },
];

// En el PDF van en 2 filas × 4 columnas, en este orden de lectura (como el original)
export const RIESGOS = [
  { value: "violencia", label: "Violencia familiar" },
  { value: "explotacion", label: "Explotación sexual" },
  { value: "trata", label: "Trata" },
  { value: "captacion", label: "Captación por terceros" },
  { value: "calle", label: "Situación de calle" },
  { value: "suicida", label: "Riesgo suicida" },
  { value: "terceros", label: "Riesgo para terceros" },
  { value: "otro", label: "Otro:", formLabel: "Otro" },
];

// Filas vacías de la sección 2 para una variante
export const accionesVacias = (variante) =>
  Object.fromEntries((variante?.acciones ?? []).map((accion) => [accion.id, { registro: "", responsable: "", observacion: "" }]));

// Estado vacío del formulario: ningún campo es obligatorio y nada se completa solo (ni número, ni fecha, ni hora).
// Las filas de la sección 2 dependen de la variante: se arman con `accionesVacias(variante)`.
export const PARADERO_VACIO = {
  // Encabezado: lo escribe quien completa el informe; la app nunca genera, sugiere ni incrementa el número
  informeNumero: "",
  fechaConfeccion: "",
  horaConfeccion: "",
  incidente911: "",
  // 1. Institución
  escuela: "",
  directivo: "",
  escuelaDireccion: "",
  escuelaTelefono: "",
  escuelaMail: "",
  // 2. Acciones realizadas desde la escuela: { [id de la acción]: { registro, responsable, observacion } }
  acciones: {},
  // 3. Identificación del NNA
  nnaNombre: "",
  nnaDni: "",
  nnaFechaNacimiento: "",
  nnaEdad: "",
  nnaNacionalidad: "",
  // Fotografía reciente (JPEG reducido en dataURL): solo en memoria mientras el formulario está abierto
  foto: null,
  // 4. Descripción física
  altura: "",
  peso: "",
  contextura: "",
  colorPiel: "",
  colorOjos: "",
  cabello: "",
  senas: "",
  // 5. Vestimenta
  vestSuperior: "",
  vestInferior: "",
  calzado: "",
  vestOtros: "",
  // 6. Circunstancias de la ausencia
  ausenciaFecha: "",
  ausenciaHora: "",
  ultimaPersona: "",
  lugar: "",
  comoSeVio: [],
  acompanadoDetalle: "",
  vehiculoDetalle: "",
  transporteDetalle: "",
  // 7. Información para la búsqueda
  lugares: [],
  lugarFamiliar: "",
  lugarReferente: "",
  lugarPareja: "",
  lugarAmigos: "",
  lugarClub: "",
  lugarOtros: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  whatsapp: "",
  x: "",
  redOtra: "",
  // 8. Factores de vulnerabilidad y riesgo
  ausentismoProlongado: "",
  cantidadFaltas: "",
  saludMental: "",
  medicacion: "",
  autolesiones: "",
  consumo: "",
  sustancias: "",
  riesgos: [],
  riesgoOtro: "",
  observaciones: "",
  // 9. Contexto
  situacionEmocional: "",
  manifestaciones: "",
  conflictos: "",
  personasPosibles: "",
  // Cierre: firma manuscrita (PNG en dataURL) opcional y aclaración. El sello se coloca a mano sobre el papel.
  firma: null,
  firmaAclaracion: "",
};
