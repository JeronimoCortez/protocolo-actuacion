// Anexo I · Formulario de Acta – Ley N.° 9054: textos de ayuda de la app y opciones del formulario.
// Los textos fijos del PDF están en lib/actaPdf.js, copiados del original (app/data/anexos/Anexo_1.pdf).

export const ACTA_USO = {
  title: "¿Cuándo utilizar esta acta?",
  intro: "Esta acta debe utilizarse exclusivamente en los siguientes casos previstos en el Protocolo:",
  items: [
    { apartado: "Apartado 1.3.1", texto: "Abuso sexual intrafamiliar, de adultos convivientes o del entorno cercano del NNA." },
    { apartado: "Apartado 1.4.1 a)", texto: "Violencia de adultos intrafamiliar o del entorno cercano, cuando se ejerce directamente contra el NNA." },
    { apartado: "Apartado 1.12", texto: "Embarazos en niñas, adolescentes y personas con capacidad de gestar menores de 13 años." },
  ],
};

export const ACTA_FILENAME = "Anexo-I-Acta-Ley-9054.pdf";

// Casillas: `value` es lo que guarda el formulario, `label` lo que se imprime junto a la casilla
export const ESCOLARIDAD = [
  { value: "inicial", label: "Inicial" },
  { value: "primaria", label: "Primaria" },
  { value: "secundaria", label: "Secundaria" },
];
export const NIVEL = [
  { value: "salita", label: "Salita" },
  { value: "grado", label: "Grado" },
  { value: "anio", label: "Año" },
];
// El original tiene una tercera casilla sin etiqueta: se imprime vacía y no va en el formulario
export const MODALIDAD = [
  { value: "comun", label: "Común" },
  { value: "especial", label: "Especial" },
];
export const HORARIO = [
  { value: "simple", label: "J. Simple", formLabel: "Jornada simple" },
  { value: "extendida", label: "J. Extendida", formLabel: "Jornada extendida" },
  { value: "completa", label: "J. Completa", formLabel: "Jornada completa" },
];
export const SEXO = [
  { value: "M", label: "M" },
  { value: "F", label: "F" },
  { value: "X", label: "X" },
];
export const SI_NO = [
  { value: "si", label: "SI", formLabel: "Sí" },
  { value: "no", label: "NO", formLabel: "No" },
];
export const ORGANISMOS = [
  { value: "ETI", label: "ETI" },
  { value: "PPMI", label: "PPMI" },
  { value: "DAE", label: "DAE" },
  { value: "OTRAS", label: "OTRAS", formLabel: "Otras" },
];

// Estado vacío del formulario: ningún campo es obligatorio y nada se completa solo (ni la fecha de hoy)
export const ACTA_VACIA = {
  // Número de acta: lo escribe quien la completa; la app nunca lo genera, sugiere ni incrementa
  actaNumero: "",
  actaAnio: "",
  fechaActa: "",
  nombreNna: "",
  fechaNacimiento: "",
  dni: "",
  sexo: "",
  nacionalidad: "",
  domicilio: "",
  localidadNna: "",
  grupoFamiliar: "",
  escolaridad: "",
  nivel: "",
  nivelDetalle: "",
  modalidad: "",
  horario: "",
  conocimientoNombre: "",
  conocimientoRelacion: "",
  relato: "",
  relatoLugar: "",
  relatoFecha: "",
  relatoHora: "",
  relatoPresentes: "",
  escuela: "",
  director: "",
  escuelaDireccion: "",
  escuelaLocalidad: "",
  escuelaTelefono: "",
  escuelaMail: "",
  familiaAccion: "",
  familiaDetalle: "",
  organismos: [],
  organismoOtro: "",
  organismoNombre: "",
  organismoFecha: "",
  organismoHora: "",
  // Firma manuscrita (PNG en dataURL): solo en memoria mientras el formulario está abierto
  firma: null,
  firmaAclaracion: "",
  firmaDni: "",
  firmaDomicilio: "",
  firmaTelefono: "",
};
