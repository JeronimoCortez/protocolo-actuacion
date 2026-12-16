import ejeCinco from "./ejes/ejeCinco.json";
import ejeCuatro from "./ejes/ejeCuatro.json";
import ejeDiez from "./ejes/ejeDiez.json";
import ejeDos from "./ejes/ejeDos.json";
import ejeNueve from "./ejes/ejeNueve.json";
import ejeOcho from "./ejes/ejeOcho.json";
import ejeOnce from "./ejes/ejeOnce.json";
import ejeSeis from "./ejes/ejeSeis.json";
import ejeSiete from "./ejes/ejeSiete.json";
import ejeTres from "./ejes/ejeTres.json";
import ejeUno from "./ejes/ejeUno.json";
import {
  normalizeSearchText,
  prepareFlexibleSearchIndex,
  searchFlexibleIndex,
} from "../lib/flexibleSearch";

import datosInteresRaw from "./contactos/datos_interes.json";
import capitalData from "./contactos/por-departamento/capital/capital.json";
import godoyCruzData from "./contactos/por-departamento/godoy-cruz/godoy-cruz.json";
import guaymallenData from "./contactos/por-departamento/guaymallen/guaymallen.json";
import juninData from "./contactos/por-departamento/junin/junin.json";
import laPazData from "./contactos/por-departamento/la-paz/la-paz.json";
import lasHerasData from "./contactos/por-departamento/las-heras/las-heras.json";
import lavalleData from "./contactos/por-departamento/lavalle/lavalle.json";
import lujanData from "./contactos/por-departamento/lujan/lujan.json";
import maipuData from "./contactos/por-departamento/maipu/maipu.json";
import malargueData from "./contactos/por-departamento/malargue/malargue.json";
import rivadaviaData from "./contactos/por-departamento/rivadavia/rivadavia.json";
import sanCarlosData from "./contactos/por-departamento/san-carlos/san-carlos.json";
import sanMartinData from "./contactos/por-departamento/san-martin/san-martin.json";
import sanRafaelData from "./contactos/por-departamento/san-rafael/san-rafael.json";
import santaRosaData from "./contactos/por-departamento/santa-rosa/santa-rosa.json";
import tunuyanData from "./contactos/por-departamento/tunuyan/tunuyan.json";
import tupungatoData from "./contactos/por-departamento/tupungato/tupungato.json";
import generalAlvearData from "./contactos/por-departamento/general-alvear/general-alvear.json";

const EJE_DATASETS = [ejeUno, ejeDos, ejeTres, ejeCuatro, ejeCinco, ejeSeis, ejeSiete, ejeOcho, ejeNueve, ejeDiez, ejeOnce];

// Ejes para la franja del header, en orden 1 → 11.
export const ejesNav = EJE_DATASETS.map((eje) => ({ numero: String(eje.numero).trim(), nombre: eje.nombre })).sort(
  (a, b) => Number(a.numero) - Number(b.numero)
);

const DEPARTMENT_SOURCES = [
  { label: "Capital", data: capitalData },
  { label: "Godoy Cruz", data: godoyCruzData },
  { label: "Guaymallen", data: guaymallenData },
  { label: "Junin", data: juninData },
  { label: "La Paz", data: laPazData },
  { label: "Las Heras", data: lasHerasData },
  { label: "Lavalle", data: lavalleData },
  { label: "Lujan", data: lujanData },
  { label: "Maipu", data: maipuData },
  { label: "Malargue", data: malargueData },
  { label: "Rivadavia", data: rivadaviaData },
  { label: "San Carlos", data: sanCarlosData },
  { label: "San Martin", data: sanMartinData },
  { label: "San Rafael", data: sanRafaelData },
  { label: "Santa Rosa", data: santaRosaData },
  { label: "Tunuyan", data: tunuyanData },
  { label: "Tupungato", data: tupungatoData },
  { label: "General Alvear", data: generalAlvearData },
];

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  return [value];
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function collectNamesFromObject(value, bucket = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectNamesFromObject(item, bucket));
    return bucket;
  }

  if (!isObject(value)) return bucket;

  if (typeof value.nombre === "string" && value.nombre.trim()) {
    bucket.push(value.nombre.trim());
  }

  Object.values(value).forEach((nestedValue) => collectNamesFromObject(nestedValue, bucket));
  return bucket;
}

function buildEjeEntries() {
  const entries = [];

  EJE_DATASETS.forEach((eje, ejeIndex) => {
    const ejeNumero = String(eje?.numero ?? ejeIndex + 1).trim();
    const ejeNombre = String(eje?.nombre ?? "").trim();
    if (!ejeNombre) return;

    entries.push({
      id: `eje-${ejeNumero}-${ejeIndex}`,
      type: "eje",
      title: `Eje ${ejeNumero}: ${ejeNombre}`,
      subtitle: "Eje",
      href: `/protocolos?eje=${encodeURIComponent(ejeNumero)}`,
    });

    toArray(eje?.subejes).forEach((subeje, subejeIndex) => {
      const subejeNumero = String(subeje?.numero ?? "").trim();
      const subejeNombre = String(subeje?.nombre ?? "").trim();
      if (!subejeNumero || !subejeNombre) return;

      entries.push({
        id: `subeje-${ejeNumero}-${subejeNumero}-${subejeIndex}`,
        type: "subeje",
        title: `${subejeNumero} - ${subejeNombre}`,
        subtitle: `Subeje del Eje ${ejeNumero}`,
        href: `/protocolos?eje=${encodeURIComponent(ejeNumero)}&subeje=${encodeURIComponent(subejeNumero)}`,
      });
    });
  });

  return entries;
}

function buildContactoEntries() {
  const entries = [];

  const addContactEntry = (title, subtitle) => {
    const cleanTitle = String(title ?? "").trim();
    if (!cleanTitle) return;

    entries.push({
      id: `contacto-${entries.length}-${normalizeSearchText(cleanTitle).replace(/\s+/g, "-")}`,
      type: "contacto",
      title: cleanTitle,
      subtitle,
      href: `/recursos-contactos?search=${encodeURIComponent(cleanTitle)}`,
    });
  };

  toArray(datosInteresRaw?.datos).forEach((dato) => {
    addContactEntry(dato?.nombre, "Contacto · Datos de interés");
    collectNamesFromObject(dato).forEach((name) => addContactEntry(name, "Contacto · Datos de interés"));
  });

  DEPARTMENT_SOURCES.forEach((department) => {
    toArray(department?.data?.categorias).forEach((categoria) => {
      addContactEntry(categoria?.nombre, `Contacto · ${department.label}`);
      toArray(categoria?.organismos).forEach((organismo) => {
        addContactEntry(organismo?.nombre, `Contacto · ${department.label}`);
      });
    });
  });

  return entries;
}

function dedupeEntries(entries) {
  const seen = new Set();
  return entries.filter((entry) => {
    const key = `${entry.type}::${normalizeSearchText(entry.title)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Secciones del sitio que no salen de los datos de ejes ni de contactos
const PAGE_ENTRIES = [
  {
    id: "pagina-acta",
    type: "pagina",
    title: "Acta de situaciones emergentes",
    subtitle: "Acta · Modelo para registrar el emergente",
    href: "/acta",
  },
];

export const HEADER_SEARCH_INDEX = dedupeEntries([
  ...PAGE_ENTRIES,
  ...buildEjeEntries(),
  ...buildContactoEntries(),
]);

const HEADER_FLEX_SEARCH_INDEX = prepareFlexibleSearchIndex(HEADER_SEARCH_INDEX, (entry) => ({
  primary: entry.title,
  secondary: entry.subtitle,
  keywords: `${entry.type} ${entry.subtitle}`,
}));

export function matchHeaderSearchEntries(query) {
  return searchFlexibleIndex(HEADER_FLEX_SEARCH_INDEX, query);
}
