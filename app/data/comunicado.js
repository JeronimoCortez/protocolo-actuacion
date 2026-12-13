// Comunicados editables que un paso (o una condición de un paso) muestra con la clave `comunicado` (ver data/ejes).
// Única fuente del texto para la pantalla, la copia al portapapeles y el PDF (lib/comunicadoPdf.js).
// Los datos a completar van como marcadores `{{campo}}` dentro del texto.
//
// Cada comunicado se arma con bloques, en orden:
// - { tipo: "parrafo", texto, negrita? }: párrafo justificado con campos en línea (`negrita`: subtítulo, ej. "Acciones realizadas:").
// - { tipo: "lista", items, vinieta, espacio }: ítems sin símbolo en pantalla ni en la copia. `vinieta`: color del punto
//   en el PDF (null: sin punto). Cada ítem: { texto, titulo? (encabezado en negrita), opcional? ({ id, label }:
//   interruptor para incluirlo o no, activado por defecto) }. `espacio`: separación entre ítems en el PDF.
// - { tipo: "firma", filas }: renglones con líneas para firmar. Cada campo: { label, manuscrita? (línea para firmar a
//   mano: no es un input y no va en la copia), campo? (dato a completar) }.
// - { tipo: "cierre", lineas, espacioAntes, interlineado }: líneas cortas sin justificar ({ texto, negrita? }).
// El título (opcional) va centrado con línea inferior; el saludo, en negrita.

// Comunicado oficial ante amenazas de intimidación pública: lo comparten el 10.1 (paso 5) y el modelo del 11.2 (paso 3).
// Solo cambian quién se nombra en el pedido de supervisar las pertenencias ("estudiantes" en el 10.1, "menores" en
// el 11.2: la diferencia es intencional, así figura en el decreto) y la viñeta de las medidas en el PDF.
const bloquesAmenazas = ({ pertenenciasDe, vinieta }) => [
  {
    tipo: "parrafo",
    texto:
      "La Dirección de la Escuela {{institucion}} se dirige a ustedes con el fin de brindar tranquilidad y garantizar el resguardo efectivo de la integridad física de nuestros estudiantes ante los sucesos de público conocimiento.",
  },
  {
    tipo: "parrafo",
    texto:
      "Informamos que, desde el primer momento, esta institución ha procedido de manera inmediata activando los protocolos vigentes y articulando acciones con los organismos técnicos de la Dirección General de Escuelas (DAE) y el Ministerio de Seguridad.",
  },
  {
    tipo: "parrafo",
    texto: "En virtud de priorizar la seguridad y el normal desarrollo de las clases, comunicamos las medidas adoptadas:",
  },
  {
    tipo: "lista",
    vinieta,
    espacio: 5,
    items: [
      {
        titulo: "Articulación de Seguridad:",
        texto:
          "Se ha dado intervención a la fuerza policial de investigaciones y se trabaja bajo el asesoramiento de equipos técnicos especializados para la evaluación y seguimiento del caso.",
      },
      {
        titulo: "Trazabilidad y Prevención:",
        texto:
          "Se han reforzado las rondas de inspección en las instalaciones y se ha establecido un registro de ingreso y egreso supervisado a sectores comunes.",
      },
      {
        titulo: "Gestión de Pertenencias:",
        texto:
          "De manera preventiva y hasta nuevo aviso, se solicita que los estudiantes concurran únicamente con carpeta y cartuchera, evitando el ingreso de mochilas al establecimiento para facilitar la supervisión del entorno escolar.",
      },
      {
        titulo: "Acompañamiento Profesional:",
        texto:
          "El Servicio de Orientación Escolar se encuentra a disposición para brindar los primeros auxilios psicológicos y contención a aquellos estudiantes que manifiesten inquietudes o miedos derivados de esta situación.",
      },
    ],
  },
  {
    tipo: "parrafo",
    texto:
      `Apelamos a la corresponsabilidad parental, solicitando a las familias dialogar con sus hijos sobre el uso responsable de las redes sociales y las graves consecuencias legales de las conductas de intimidación pública. Asimismo, pedimos supervisar activamente los dispositivos móviles y las pertenencias de los ${pertenenciasDe} para asegurar que no ingresen objetos que puedan poner en riesgo la convivencia.`,
  },
  {
    tipo: "parrafo",
    texto:
      "Reafirmamos nuestro compromiso inalienable de garantizar la previsibilidad institucional y el cuidado de las trayectorias educativas de nuestros estudiantes en un entorno protegido.",
  },
  {
    tipo: "parrafo",
    texto: "El Equipo Directivo queda a su entera disposición para cualquier consulta o coordinación necesaria.",
  },
  {
    tipo: "cierre",
    espacioAntes: 15.9,
    interlineado: 13.1,
    lineas: [
      { texto: "Equipo Directivo", negrita: true },
      { texto: "Escuela {{escuela}}" },
      { texto: "Dirección General de Escuelas", negrita: true },
    ],
  },
];

// Protocolo 10.1 · Amenazas de intimidación pública, paso 5. El texto debe coincidir con el del PDF estático
// (app/data/comunicados/Comunicado_Oficial_Eje10_10.1.pdf) y con las `acciones` del paso 5 de ejeDiez.json, que
// siguen usando el resumen de pasos y la Hoja de ruta.
const INTIMIDACION_PUBLICA = {
  id: "intimidacion-publica",
  titulo: "COMUNICADO OFICIAL",
  saludo: "A la comunidad educativa:",
  bloques: bloquesAmenazas({ pertenenciasDe: "estudiantes", vinieta: null }),
  // Campos a completar: `label` es el nombre accesible del input y `placeholder` la pista corta.
  // `tipo: "fecha"`: input de fecha, se muestra y se copia como dd/mm/aaaa. `vacio`: lo que queda si no se completa.
  // `anchoBlanco` (opcional): ancho en el PDF del espacio en blanco cuando no se completa.
  campos: {
    institucion: { label: "Nombre de la institución", placeholder: "nombre de la institución" },
    escuela: { label: "Nombre o número de la escuela", placeholder: "nombre o número" },
  },
  // Precarga con la escuela que recuerda la Hoja de ruta (lo mismo que usa el acta)
  precargaEscuela: ["institucion", "escuela"],
  // Aviso suave cuando falta algún dato (null: sin aviso)
  avisoIncompleto: null,
  // Membrete y pie del PDF (textos del PDF estático). `panel`: fondo claro del ícono.
  pdf: {
    eje: 10,
    color: "#6767AD",
    textColor: "#FFFFFF",
    panel: "#ECECF6",
    alto: 78.5,
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 10 · ARMAS, EXPLOSIVOS E INCIDENTE POR CONFLICTO EXTERNO",
    titulo: "Comunicado oficial",
    tituloSize: 25,
    subtitulo: "Protocolo 10.1 · Amenazas de intimidación pública en instituciones educativas",
    pie: "Protocolo de Actuación ante Situaciones Emergentes en el Ámbito Educativo · DAE – DGE Mendoza · Comunicado oficial · Protocolo 10.1",
  },
  filename: "Comunicado-Oficial-Eje10-10.1.pdf",
};

// Protocolo 11.2 · Interacción con las familias, paso 3, modelo de comunicación institucional sugerido. El texto debe
// coincidir con el del PDF estático (app/data/comunicados/Comunicacion_Institucional_Eje11_11.2.pdf) y con las
// `acciones` de la condición `modelo_de_comunicación_institucional_sugerido` de ejeOnce.json, que siguen usando el
// resumen de pasos y la Hoja de ruta.
const COMUNICACION_INSTITUCIONAL = {
  id: "comunicacion-institucional",
  // Sin título en el PDF ni en la copia; en pantalla se muestra `tituloPantalla`
  titulo: null,
  tituloPantalla: "Comunicación institucional",
  saludo: "A la comunidad educativa:",
  bloques: [
    {
      tipo: "parrafo",
      texto:
        "Por medio de la presente, informamos que el día {{fechaEmergente}}, durante la jornada escolar, se registró un emergente que requirió la intervención del Equipo Directivo y del equipo de la DAE correspondiente.",
    },
    {
      tipo: "parrafo",
      texto: "Queremos llevar tranquilidad a las familias informando que se procedió de manera inmediata activando los protocolos institucionales vigentes.",
    },
    { tipo: "parrafo", texto: "Acciones realizadas:", negrita: true },
    {
      tipo: "lista",
      vinieta: "#524596",
      espacio: 4.5,
      items: [
        { texto: "Se brindó acompañamiento y contención inmediata al/los estudiante/s involucrado/s." },
        { texto: "Se dio aviso a la autoridad correspondiente (Dirección de Acompañamiento Escolar)." },
        { texto: "Se labró el registro de la situación en el libro de actas correspondiente." },
        { texto: "Se estableció comunicación con la familia, informando lo sucedido y las medidas adoptadas." },
        { texto: "Se iniciaron las intervenciones necesarias para garantizar el bienestar del estudiante y su continuidad pedagógica." },
        { texto: "Se encuentra en curso el seguimiento y evaluación del caso por parte del equipo técnico de la DAE." },
        { texto: "Se articuló con los efectores de la red…(si correspondiera)", opcional: { id: "articulacionRed", label: "Incluir esta acción" } },
      ],
    },
    {
      tipo: "parrafo",
      texto: "Reafirmamos nuestro compromiso de garantizar el bienestar, la seguridad y el cuidado de las trayectorias educativas de nuestros estudiantes.",
    },
    { tipo: "parrafo", texto: "El Equipo Directivo queda a disposición para coordinar reunión ante cualquier consulta y/o duda." },
    { tipo: "parrafo", texto: "Atentamente," },
    {
      tipo: "firma",
      filas: [
        [
          { label: "Firma:", manuscrita: true },
          { label: "Aclaración:", campo: "aclaracion" },
        ],
        [
          { label: "Cargo / Área:", campo: "cargo" },
          { label: "Fecha:", campo: "fechaEmision" },
        ],
      ],
    },
    {
      tipo: "parrafo",
      texto: "Quedamos a disposición para continuar construyendo acuerdos comunes que fortalezcan el bienestar y la comunicación institucional.",
    },
    {
      tipo: "cierre",
      espacioAntes: 0,
      interlineado: 18.9,
      lineas: [{ texto: "Saludos cordiales." }, { texto: "Dirección General de Escuelas", negrita: true }],
    },
  ],
  campos: {
    fechaEmergente: { label: "Fecha del emergente", placeholder: "dd/mm/aaaa", tipo: "fecha", anchoBlanco: 70 },
    aclaracion: { label: "Aclaración: nombre y apellido de quien firma", placeholder: "nombre y apellido" },
    cargo: { label: "Cargo o área de quien firma", placeholder: "cargo o área" },
    fechaEmision: { label: "Fecha de emisión del comunicado", placeholder: "dd/mm/aaaa", tipo: "fecha", vacio: "__ / __ / __" },
  },
  // El acta no guarda ninguno de estos datos: no se precarga nada y ninguna fecha se completa sola
  precargaEscuela: [],
  avisoIncompleto: "Completá los datos antes de copiar o descargar",
  pdf: {
    eje: 11,
    color: "#B3ADD6",
    textColor: "#212651",
    panel: "#F1EFF8",
    alto: 76.2,
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 11 · COMUNICACIÓN INSTITUCIONAL DE SITUACIONES EMERGENTES",
    titulo: "Comunicación institucional",
    tituloSize: 23,
    subtitulo: "Protocolo 11.2 · Interacción con las familias · Modelo sugerido",
    pie: "Protocolo de Actuación ante Situaciones Emergentes en el Ámbito Educativo · DAE – DGE Mendoza · Comunicación institucional · Protocolo 11.2",
  },
  filename: "Comunicacion-Institucional-Eje11-11.2.pdf",
};

// Protocolo 11.2 · Interacción con las familias, paso 3, modelo ante amenazas de intimidación pública. El texto debe
// coincidir con el del PDF estático (app/data/comunicados/Comunicado_Amenazas_Intimidacion_Eje11_11.2.pdf) y con las
// `acciones` de la condición `modelo_ante_amenazas_de_intimidación_pública` de ejeOnce.json. Dice "menores" (no
// "estudiantes" como el 10.1) a propósito: así figura en el decreto.
const AMENAZAS_INTIMIDACION_11_2 = {
  id: "amenazas-intimidacion-11-2",
  titulo: "COMUNICADO OFICIAL",
  saludo: "A la comunidad educativa:",
  bloques: bloquesAmenazas({ pertenenciasDe: "menores", vinieta: "#524596" }),
  campos: {
    institucion: { label: "Nombre de la institución", placeholder: "nombre de la institución" },
    escuela: { label: "Nombre o número de la escuela", placeholder: "nombre o número" },
  },
  precargaEscuela: ["institucion", "escuela"],
  avisoIncompleto: "Completá los dos datos antes de copiar o descargar",
  pdf: {
    eje: 11,
    color: "#B3ADD6",
    textColor: "#212651",
    panel: "#F1EFF8",
    alto: 78.5,
    kicker: "PROTOCOLO DE ACTUACIÓN · EJE 11 · COMUNICACIÓN INSTITUCIONAL DE SITUACIONES EMERGENTES",
    titulo: "Comunicado oficial",
    tituloSize: 25,
    subtitulo: "Protocolo 11.2 · Modelo ante amenazas de intimidación pública",
    pie: "Protocolo de Actuación ante Situaciones Emergentes en el Ámbito Educativo · DAE – DGE Mendoza · Comunicado oficial · Protocolo 11.2",
  },
  filename: "Comunicado-Amenazas-Intimidacion-Eje11-11.2.pdf",
};

export const COMUNICADOS = {
  [INTIMIDACION_PUBLICA.id]: INTIMIDACION_PUBLICA,
  [COMUNICACION_INSTITUCIONAL.id]: COMUNICACION_INSTITUCIONAL,
  [AMENAZAS_INTIMIDACION_11_2.id]: AMENAZAS_INTIMIDACION_11_2,
};

export const getComunicado = (id) => COMUNICADOS[id] ?? null;

// Interruptores de los ítems opcionales, activados por defecto: { [id]: true }
export const opcionesIniciales = (comunicado) =>
  Object.fromEntries(
    comunicado.bloques.flatMap((bloque) => (bloque.tipo === "lista" ? bloque.items : [])).flatMap((item) => (item.opcional ? [[item.opcional.id, true]] : []))
  );

// Ítems de una lista que se incluyen según los interruptores
export const itemsIncluidos = (bloque, opciones = {}) => bloque.items.filter((item) => !item.opcional || opciones[item.opcional.id] !== false);

// Separa un texto en tramos fijos ({ texto }) y campos a completar ({ campo })
export function splitCampos(texto) {
  return String(texto)
    .split(/(\{\{\w+\}\})/)
    .filter(Boolean)
    .map((tramo) => {
      const match = /^\{\{(\w+)\}\}$/.exec(tramo);
      return match ? { campo: match[1] } : { texto: tramo };
    });
}

// Valor de un campo listo para mostrar: fechas "aaaa-mm-dd" → "dd/mm/aaaa"; espacios limpios
export function valorCampo(comunicado, campo, valores = {}) {
  const valor = String(valores[campo] ?? "").replace(/\s+/g, " ").trim();
  if (comunicado.campos[campo]?.tipo !== "fecha") return valor;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

// Espacio que ocupa un dato vacío en la copia: queda en blanco para completarlo a mano, sin corchetes
const BLANCO_TEXTO = " ".repeat(12);

// Texto plano del comunicado con los datos reemplazados.
// Título, saludo y párrafos separados por una línea en blanco; cada ítem de lista y cada línea de firma y cierre en
// su propia línea, sin viñetas. La línea para firmar a mano no va en la copia.
export function comunicadoTextoPlano(comunicado, valores = {}, opciones = opcionesIniciales(comunicado)) {
  const completar = (texto) =>
    splitCampos(texto)
      .map((tramo) => (tramo.campo ? valorCampo(comunicado, tramo.campo, valores) || BLANCO_TEXTO : tramo.texto))
      .join("")
      .trim();

  const partes = [comunicado.titulo, comunicado.saludo].filter(Boolean);
  comunicado.bloques.forEach((bloque, index) => {
    if (bloque.tipo === "lista") {
      const items = itemsIncluidos(bloque, opciones).map((item) => (item.titulo ? `${item.titulo} ${completar(item.texto)}` : completar(item.texto)));
      if (!items.length) return;
      // Un subtítulo en negrita justo antes de la lista va pegado a ella (ej.: "Acciones realizadas:")
      if (comunicado.bloques[index - 1]?.negrita) partes.push(`${partes.pop()}\n${items.join("\n")}`);
      else partes.push(items.join("\n"));
      return;
    }
    if (bloque.tipo === "firma") {
      const lineas = bloque.filas.flat().flatMap((campo) => {
        if (campo.manuscrita) return [];
        const valor = valorCampo(comunicado, campo.campo, valores) || comunicado.campos[campo.campo]?.vacio || "";
        return [`${campo.label} ${valor}`.trim()];
      });
      partes.push(lineas.join("\n"));
      return;
    }
    if (bloque.tipo === "cierre") {
      partes.push(bloque.lineas.map((linea) => completar(linea.texto)).join("\n"));
      return;
    }
    partes.push(completar(bloque.texto));
  });
  return partes.join("\n\n");
}
