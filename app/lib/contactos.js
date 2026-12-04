import datosInteresRaw from "../data/contactos/datos_interes.json";
import capitalData from "../data/contactos/por-departamento/capital/capital.json";
import godoyCruzData from "../data/contactos/por-departamento/godoy-cruz/godoy-cruz.json";
import guaymallenData from "../data/contactos/por-departamento/guaymallen/guaymallen.json";
import juninData from "../data/contactos/por-departamento/junin/junin.json";
import laPazData from "../data/contactos/por-departamento/la-paz/la-paz.json";
import lasHerasData from "../data/contactos/por-departamento/las-heras/las-heras.json";
import lavalleData from "../data/contactos/por-departamento/lavalle/lavalle.json";
import lujanData from "../data/contactos/por-departamento/lujan/lujan.json";
import maipuData from "../data/contactos/por-departamento/maipu/maipu.json";
import malargueData from "../data/contactos/por-departamento/malargue/malargue.json";
import rivadaviaData from "../data/contactos/por-departamento/rivadavia/rivadavia.json";
import sanCarlosData from "../data/contactos/por-departamento/san-carlos/san-carlos.json";
import sanMartinData from "../data/contactos/por-departamento/san-martin/san-martin.json";
import sanRafaelData from "../data/contactos/por-departamento/san-rafael/san-rafael.json";
import santaRosaData from "../data/contactos/por-departamento/santa-rosa/santa-rosa.json";
import tunuyanData from "../data/contactos/por-departamento/tunuyan/tunuyan.json";
import tupungatoData from "../data/contactos/por-departamento/tupungato/tupungato.json";
import generalAlvearData from "../data/contactos/por-departamento/general-alvear/general-alvear.json";

export const DATOS_INTERES_LABEL = "Datos de interés";
const DEFAULT_CATEGORY_LABEL = "Categoría";

// Los id coinciden con la carpeta/slug del JSON y no cambian; label es la etiqueta visible.
export const DEPARTMENT_SOURCES = [
  { id: "capital", label: "Capital", data: capitalData },
  { id: "godoy-cruz", label: "Godoy Cruz", data: godoyCruzData },
  { id: "guaymallen", label: "Guaymallén", data: guaymallenData },
  { id: "junin", label: "Junín", data: juninData },
  { id: "la-paz", label: "La Paz", data: laPazData },
  { id: "las-heras", label: "Las Heras", data: lasHerasData },
  { id: "lavalle", label: "Lavalle", data: lavalleData },
  { id: "lujan", label: "Luján", data: lujanData },
  { id: "maipu", label: "Maipú", data: maipuData },
  { id: "malargue", label: "Malargüe", data: malargueData },
  { id: "rivadavia", label: "Rivadavia", data: rivadaviaData },
  { id: "san-carlos", label: "San Carlos", data: sanCarlosData },
  { id: "san-martin", label: "San Martín", data: sanMartinData },
  { id: "san-rafael", label: "San Rafael", data: sanRafaelData },
  { id: "santa-rosa", label: "Santa Rosa", data: santaRosaData },
  { id: "tunuyan", label: "Tunuyán", data: tunuyanData },
  { id: "tupungato", label: "Tupungato", data: tupungatoData },
  { id: "general-alvear", label: "General Alvear", data: generalAlvearData },
];

// Contactos destacados, fijados arriba fuera del orden A–Z. El orden de las claves define su orden.
// Los id salen de la posición en datos_interes.json (interes-<índice>): si se reordena el JSON, actualizar acá.
export const FEATURED_CONTACT_IDS = {
  "interes-0": "dae", // Dirección de Acompañamiento Escolar (DAE)
  "interes-1": "emergencias", // Servicio Coordinado de Emergencias
};

export const PHONE_KEYS = new Set(["telefono", "telefonos", "numero", "numeros", "whatsapp", "fax"]);
export const LINK_KEYS = new Set(["enlace", "fuente", "url", "sitio_web"]);
export const EMAIL_KEYS = new Set(["correo", "correos", "coreo", "email", "e-mail", "mail"]);
export const HIDDEN_DETAIL_KEYS = new Set(["nombre", "origen"]);

export function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  return [value];
}

export function formatLabel(label) {
  return String(label).replaceAll("_", " ").replaceAll("-", " ").replace(/\s+/g, " ").trim();
}

// Etiquetas visibles de las claves del JSON (con tildes); el resto se arma con formatLabel.
const DETAIL_LABELS = {
  admisiones: "Admisiones",
  atencion: "Atención",
  categoria: "Categoría",
  coreo: "Correo",
  correo: "Correo",
  correos: "Correos",
  departamento: "Departamento",
  descripcion: "Descripción",
  descripcion_guardia: "Descripción de la guardia",
  direccion: "Dirección",
  enlace: "Enlace",
  enlace_explicacion_interactiva: "Explicación interactiva",
  enlace_explicacion_plataforma: "Explicación de la plataforma",
  fax: "Fax",
  fuente: "Fuente",
  georreferencia: "Georreferencia",
  horario: "Horario",
  informacion: "Información",
  internos: "Internos",
  numero: "Número",
  numeros: "Números",
  opcion: "Opción",
  referencia: "Referencia",
  telefono: "Teléfono",
  telefonos: "Teléfonos",
  whatsapp: "WhatsApp",
};

export function getDetailLabel(key) {
  const known = DETAIL_LABELS[String(key).toLowerCase()];
  if (known) return known;
  const text = formatLabel(key);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function looksLikePhone(value) {
  const text = String(value).trim();
  if (!text) return false;
  const digits = text.replace(/\D/g, "");
  return digits.length >= 6;
}

export function toPhoneHref(value) {
  return `tel:${String(value).replace(/[^\d+]/g, "")}`;
}

export function collectPhones(value, currentKey = "", bucket = []) {
  if (value === null || value === undefined) return bucket;

  if (typeof value === "string" || typeof value === "number") {
    if (PHONE_KEYS.has(currentKey)) bucket.push(String(value));
    return bucket;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectPhones(item, currentKey, bucket));
    return bucket;
  }

  if (isObject(value)) {
    Object.entries(value).forEach(([key, nestedValue]) => collectPhones(nestedValue, key, bucket));
  }

  return bucket;
}

export function collectLinks(value, currentKey = "", bucket = []) {
  if (value === null || value === undefined) return bucket;

  if (typeof value === "string") {
    const looksLikeUrl = value.startsWith("http://") || value.startsWith("https://");
    if (LINK_KEYS.has(currentKey) || looksLikeUrl) bucket.push(value);
    return bucket;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectLinks(item, currentKey, bucket));
    return bucket;
  }

  if (isObject(value)) {
    Object.entries(value).forEach(([key, nestedValue]) => collectLinks(nestedValue, key, bucket));
  }

  return bucket;
}

export function collectEmails(value, currentKey = "", bucket = []) {
  if (value === null || value === undefined) return bucket;

  if (typeof value === "string") {
    const looksLikeEmail = value.includes("@");
    if (EMAIL_KEYS.has(currentKey) || looksLikeEmail) bucket.push(value);
    return bucket;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectEmails(item, currentKey, bucket));
    return bucket;
  }

  if (isObject(value)) {
    Object.entries(value).forEach(([key, nestedValue]) => collectEmails(nestedValue, key, bucket));
  }

  return bucket;
}

function cleanValues(values) {
  return values.map((value) => String(value).trim()).filter(Boolean);
}

// Devuelve los valores limpios de la primera fuente que tenga alguno.
function firstSourceValues(collect, sources) {
  for (const source of sources) {
    const values = cleanValues(collect(source));
    if (values.length) return values;
  }
  return [];
}

function linkDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function resolvePrimaryAccess(...sources) {
  const phones = firstSourceValues(collectPhones, sources);
  if (phones.length) {
    return {
      kind: "phone",
      label: phones[0],
      href: `tel:${phones[0].replace(/\s+/g, "")}`,
      display: phones[0],
    };
  }

  const [email] = firstSourceValues(collectEmails, sources);
  if (email) {
    return {
      kind: "email",
      label: email,
      href: `mailto:${email}`,
      display: email,
    };
  }

  const [link] = firstSourceValues(collectLinks, sources);
  if (link) {
    return {
      kind: "link",
      label: link,
      href: link,
      display: linkDomain(link),
    };
  }

  return {
    kind: "none",
    label: "Sin dato principal",
    href: "",
    display: "Sin dato principal",
  };
}

// Teléfonos además del principal (para el chip "+N más"). Cuenta en la misma fuente que dio el principal.
function countExtraPhones(...sources) {
  const phones = firstSourceValues(collectPhones, sources);
  return Math.max(0, new Set(phones).size - 1);
}

function buildContact({ id, name, subtitle, category = null, department = null, sources, details }) {
  return {
    id,
    name,
    subtitle,
    category,
    department,
    primaryAccess: resolvePrimaryAccess(...sources),
    extraPhones: countExtraPhones(...sources),
    details,
    featured: FEATURED_CONTACT_IDS[id] ?? null,
  };
}

export function normalizeDepartmentContacts() {
  const contacts = [];

  DEPARTMENT_SOURCES.forEach((department) => {
    const categorias = toArray(department.data?.categorias).filter(isObject);
    categorias.forEach((categoria, categoryIndex) => {
      const categoryName = categoria.nombre ?? DEFAULT_CATEGORY_LABEL;
      const organismos = toArray(categoria.organismos).filter(isObject);
      organismos.forEach((organismo, orgIndex) => {
        contacts.push(
          buildContact({
            id: `${department.id}-${categoryIndex}-${orgIndex}`,
            name: organismo.nombre ?? "Contacto sin nombre",
            subtitle: `${department.label} · ${categoryName}`,
            category: categoryName,
            department: { id: department.id, label: department.label },
            sources: [organismo],
            details: {
              departamento: department.label,
              categoria: categoryName,
              ...organismo,
            },
          })
        );
      });
    });
  });

  return contacts;
}

export function normalizeInteresContacts() {
  const contacts = [];
  const datos = toArray(datosInteresRaw?.datos).filter(isObject);

  datos.forEach((dato, datoIndex) => {
    const groupedKeys = ["centros", "equipos", "guardias", "numeros"];
    const groupedItems = groupedKeys.flatMap((key) =>
      toArray(dato[key]).map((item, index) => ({ item, key, index })).filter(({ item }) => isObject(item))
    );

    if (groupedItems.length) {
      groupedItems.forEach(({ item, key, index }) => {
        contacts.push(
          buildContact({
            id: `interes-${datoIndex}-${key}-${index}`,
            name: item.nombre ?? dato.nombre ?? "Contacto sin nombre",
            subtitle: `${DATOS_INTERES_LABEL} · ${dato.nombre ?? "Referencia"}`,
            sources: [item, dato],
            details: {
              referencia: dato.nombre ?? "",
              ...item,
            },
          })
        );
      });
      return;
    }

    contacts.push(
      buildContact({
        id: `interes-${datoIndex}`,
        name: dato.nombre ?? "Contacto sin nombre",
        subtitle: DATOS_INTERES_LABEL,
        sources: [dato],
        details: {
          ...dato,
        },
      })
    );
  });

  return contacts;
}

export function getDepartmentCounts() {
  const counts = new Map(DEPARTMENT_SOURCES.map((department) => [department.id, 0]));
  normalizeDepartmentContacts().forEach((contact) => {
    counts.set(contact.department.id, counts.get(contact.department.id) + 1);
  });
  return DEPARTMENT_SOURCES.map(({ id, label }) => ({ id, label, count: counts.get(id) }));
}

// ---------- Orden y agrupación ----------

const nameCollator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

// Departamentos con su conteo, en orden A–Z por etiqueta (selector y grilla de "sin elegir").
export function getDepartmentOptions() {
  return getDepartmentCounts().sort((a, b) => nameCollator.compare(a.label, b.label));
}

export function compareContactsByName(a, b) {
  return nameCollator.compare(a.name, b.name);
}

// Orden por nombre sin fijar destacados. direction: "asc" (A–Z) | "desc" (Z–A).
export function sortByName(contacts, direction = "asc") {
  const sign = direction === "desc" ? -1 : 1;
  return [...contacts].sort((a, b) => sign * compareContactsByName(a, b));
}

const FEATURED_ORDER = Object.values(FEATURED_CONTACT_IDS);

// Separa los destacados (en el orden de FEATURED_CONTACT_IDS) del resto (A–Z o Z–A según direction).
export function splitFeatured(contacts, direction = "asc") {
  const featured = contacts
    .filter((contact) => contact.featured)
    .sort((a, b) => FEATURED_ORDER.indexOf(a.featured) - FEATURED_ORDER.indexOf(b.featured));
  const rest = sortByName(contacts.filter((contact) => !contact.featured), direction);
  return { featured, rest };
}

// Lista plana: destacados arriba y el resto A–Z.
export function sortContacts(contacts, direction = "asc") {
  const { featured, rest } = splitFeatured(contacts, direction);
  return [...featured, ...rest];
}

// Letra inicial sin tilde (Á → A), pero la Ñ se mantiene como letra propia. Lo que no es letra va a "#".
export function getInitialLetter(name) {
  const first = String(name ?? "").trim().charAt(0).toUpperCase();
  if (first === "Ñ") return "Ñ";
  const base = first.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return /^[A-Z]$/.test(base) ? base : "#";
}

// Datos de interés: { featured, groups: [{ letter, contacts }] } con las letras en el orden pedido.
export function groupContactsByInitial(contacts, { direction = "asc" } = {}) {
  const { featured, rest } = splitFeatured(contacts, direction);
  const groups = [];
  rest.forEach((contact) => {
    const letter = getInitialLetter(contact.name);
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.contacts.push(contact);
    else groups.push({ letter, contacts: [contact] });
  });
  return { featured, groups };
}

// Por departamento: { featured, groups: [{ category, contacts }] }.
// Las categorías respetan el orden del JSON; los contactos de cada una van A–Z (o Z–A).
export function groupContactsByCategory(contacts, { direction = "asc" } = {}) {
  const { featured, rest } = splitFeatured(contacts, direction);
  const categoryOrder = [];
  const byCategory = new Map();
  contacts.forEach((contact) => {
    const category = contact.category ?? DEFAULT_CATEGORY_LABEL;
    if (!byCategory.has(category)) {
      byCategory.set(category, []);
      categoryOrder.push(category);
    }
  });
  rest.forEach((contact) => byCategory.get(contact.category ?? DEFAULT_CATEGORY_LABEL).push(contact));
  const groups = categoryOrder
    .map((category) => ({ category, contacts: byCategory.get(category) }))
    .filter((group) => group.contacts.length);
  return { featured, groups };
}
