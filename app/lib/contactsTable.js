import { PHONE_KEYS, collectEmails, collectLinks, isObject } from "./contactos";

// Tabla de contactos para imprimir / descargar (A4 horizontal). La comparten el PDF (jsPDF),
// la ventana de "Imprimir tabla" y la versión impresa de la página (Ctrl+P).

export const CONTACTS_TABLE_COLUMNS = ["Nombre", "Teléfono", "Correo / enlace", "Dirección"];
export const CONTACTS_TABLE_FOOTER = "Protocolo de Actuación · Dirección de Acompañamiento Escolar";
const SEPARATOR = " · ";

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatDate(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function unique(values) {
  return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
}

// Teléfonos con su aclaración: "148 (opción 4)", "2613862360 (WhatsApp)", "Lunes a viernes: 261…"
function collectPhoneLabels(value, key = "", bucket = []) {
  if (value === null || value === undefined) return bucket;
  const isWhatsapp = key === "whatsapp";

  if (typeof value === "string" || typeof value === "number") {
    if (PHONE_KEYS.has(key)) bucket.push(isWhatsapp ? `${value} (WhatsApp)` : String(value));
    return bucket;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectPhoneLabels(item, key, bucket));
    return bucket;
  }
  if (isObject(value)) {
    // { numero, opcion } / { atencion, numero } dentro de una clave de teléfono
    if (PHONE_KEYS.has(key) && (value.numero !== undefined || value.telefono !== undefined)) {
      const number = String(value.numero ?? value.telefono);
      const notes = [value.opcion !== undefined ? `opción ${value.opcion}` : "", isWhatsapp ? "WhatsApp" : "", value.atencion ?? ""].filter(Boolean);
      bucket.push(notes.length ? `${number} (${notes.join(", ")})` : number);
      return bucket;
    }
    Object.entries(value).forEach(([nestedKey, nestedValue]) => collectPhoneLabels(nestedValue, nestedKey, bucket));
  }
  return bucket;
}

function toText(value) {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.flatMap(toText);
  if (isObject(value)) return Object.values(value).flatMap(toText);
  return [String(value)];
}

// Una fila por contacto con todos sus datos (no depende de que la tarjeta esté abierta). Enlaces completos.
export function getContactTableRows(contacts) {
  return contacts.map((contact) => {
    const details = contact.details ?? {};
    return {
      name: contact.name || "",
      phone: unique(collectPhoneLabels(details)).join(SEPARATOR),
      emailOrLink: unique([...collectEmails(details), ...collectLinks(details)]).join(SEPARATOR),
      address: unique(toText(details.direccion)).join(SEPARATOR),
    };
  });
}

export function getContactsTableSubtitle(count, date = new Date()) {
  return `${count} contacto${count === 1 ? "" : "s"} · impreso el ${formatDate(date)}`;
}
