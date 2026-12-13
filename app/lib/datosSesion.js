// Datos que se recuerdan mientras la pestaña está abierta: escuela, profesional y cargo de la Hoja de ruta.
// Es el único acceso al almacenamiento del navegador. Se usa sessionStorage (se borra al cerrar la pestaña y no pasa a
// otras pestañas) para no dejar datos en computadoras compartidas. Nunca se guarda contenido de documentos: del acta,
// el informe de paradero y los comunicados solo se recuerda la escuela.
// Solo se llama del lado del cliente, después de montar (en el servidor no existe `window`).

const CLAVE = "protocolos-datos-sesion";
// Clave vieja en localStorage (persistía entre sesiones): se elimina sin migrar sus valores
const CLAVE_HEREDADA = "protocolos-pdf-datos";
// Evento propio para avisar en la misma pestaña (el evento `storage` solo llega a las otras)
const EVENTO = "protocolos-datos-sesion-cambio";
const CAMPOS = ["escuela", "profesional", "cargo"];

const VACIOS = { escuela: "", profesional: "", cargo: "" };

// `{ escuela, profesional, cargo }`: cadenas vacías si no hay datos o si el almacenamiento falla (modo privado, bloqueado)
export function leerDatosSesion() {
  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(CLAVE) || "{}");
    return Object.fromEntries(CAMPOS.map((campo) => [campo, String(guardado?.[campo] ?? "").trim()]));
  } catch {
    return { ...VACIOS };
  }
}

// Fusiona con lo guardado: solo escribe los campos recibidos que no estén vacíos (un campo vacío nunca borra uno
// existente). Gana la última escritura. Avisa a los componentes suscriptos si algo cambió.
export function guardarDatosSesion(parcial = {}) {
  try {
    const actual = leerDatosSesion();
    const siguiente = { ...actual };
    CAMPOS.forEach((campo) => {
      const valor = String(parcial[campo] ?? "").trim();
      if (valor) siguiente[campo] = valor;
    });
    if (CAMPOS.every((campo) => siguiente[campo] === actual[campo])) return;
    window.sessionStorage.setItem(CLAVE, JSON.stringify(siguiente));
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: siguiente }));
  } catch {}
}

// Avisa con los datos nuevos cada vez que cambian en esta pestaña. Devuelve la función para cancelar la suscripción.
export function suscribirDatosSesion(callback) {
  const alCambiar = (event) => callback(event.detail ?? leerDatosSesion());
  try {
    window.addEventListener(EVENTO, alCambiar);
  } catch {
    return () => {};
  }
  return () => window.removeEventListener(EVENTO, alCambiar);
}

// Borra lo que guardaban las versiones anteriores en localStorage (persistía hasta que alguien borrara los datos del sitio)
export function limpiarDatosHeredados() {
  try {
    window.localStorage.removeItem(CLAVE_HEREDADA);
  } catch {}
}
