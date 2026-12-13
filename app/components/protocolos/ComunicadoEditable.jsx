"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck, Copy, Download } from "lucide-react";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "../anexos/AnexoCard";
import { comunicadoTextoPlano, opcionesIniciales, splitCampos } from "../../data/comunicado";
import { guardarDatosSesion, leerDatosSesion, suscribirDatosSesion } from "../../lib/datosSesion";

// Comunicado que se completa y se usa dentro del paso (sin modal): los datos se escriben en el propio texto, se copia
// como texto plano o se descarga en PDF. Sirve para cualquier comunicado de data/comunicado.js.
// Privacidad: lo escrito vive solo en el estado de este componente; el contenido del comunicado nunca se guarda ni se
// envía a ningún servidor. Lo único que se recuerda es la escuela (lib/datosSesion.js, en sessionStorage hasta que se
// cierre la pestaña), en los campos que indica el comunicado (`precargaEscuela`): se precarga, se actualiza si cambia
// en otra parte (salvo que la persona ya la haya editado acá) y se guarda al copiar o descargar.

const ejeIconSrc = (eje) => `/icons/ejes/eje-${String(eje).padStart(2, "0")}.png`;

// Ícono del eje para el membrete del PDF, achicado (imagen pública, no son datos del comunicado)
function loadIcon(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const side = Math.min(240, img.naturalWidth);
      canvas.width = side;
      canvas.height = Math.round((img.naturalHeight * side) / img.naturalWidth);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve({ data: canvas.toDataURL("image/png") });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Copia con la API del portapapeles y, si no está (http o navegadores viejos), con un textarea temporal
async function copyText(text) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-1000px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {}
  textarea.remove();
  return copied;
}

const INPUT_EN_TEXTO =
  "mx-1 inline-block max-w-full rounded-t-sm border-0 border-b-2 border-ds-n-300 bg-ds-navy-50 px-1.5 py-0.5 align-baseline text-base font-semibold leading-6 text-ds-navy-900 outline-none transition-colors placeholder:font-normal placeholder:text-ds-n-600 focus-visible:border-ds-navy-900 focus-visible:shadow-ds-focus";
const PARRAFO = "text-base leading-7 text-ds-n-900 md:text-justify";

// `comunicado`: uno de data/comunicado.js. `accentColor`: color del eje (línea debajo del título).
// `step` (opcional): { label: "Paso 5", done, onComplete }. Al copiar o descargar con los datos completos se llama
// a `onComplete` para marcar el paso, como el formulario del Anexo I.
export default function ComunicadoEditable({ comunicado, accentColor = "var(--ds-navy-900)", step = null }) {
  const baseId = useId();
  const campos = Object.keys(comunicado.campos);
  const [valores, setValores] = useState(() => Object.fromEntries(campos.map((campo) => [campo, ""])));
  // Interruptores de los ítems opcionales (activados por defecto)
  const [opciones, setOpciones] = useState(() => opcionesIniciales(comunicado));
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  // Campos que la persona editó a mano: la escuela recordada nunca los pisa
  const editadosRef = useRef(new Set());

  // La escuela recordada se lee después de montar (en el servidor no hay sessionStorage) y se sigue si cambia en otra
  // parte de la pestaña, solo en los campos del comunicado que la usan y que la persona todavía no editó
  useEffect(() => {
    const precarga = comunicado.precargaEscuela ?? [];
    if (!precarga.length) return undefined;
    const aplicarEscuela = (escuela, soloVacios) => {
      if (!escuela) return;
      setValores((previous) =>
        Object.fromEntries(
          Object.entries(previous).map(([campo, valor]) => {
            if (!precarga.includes(campo) || editadosRef.current.has(campo) || (soloVacios && valor)) return [campo, valor];
            return [campo, escuela];
          })
        )
      );
    };
    aplicarEscuela(leerDatosSesion().escuela, true);
    return suscribirDatosSesion((datos) => aplicarEscuela(datos.escuela, false));
  }, [comunicado]);

  // Al copiar o descargar: la escuela escrita (el primer campo de escuela con valor) pasa a ser la recordada
  const recordarEscuela = () => {
    const campo = (comunicado.precargaEscuela ?? []).find((nombre) => valores[nombre]?.trim());
    if (campo) guardarDatosSesion({ escuela: valores[campo] });
  };

  const completo = campos.every((campo) => valores[campo].trim() !== "");

  const marcarPaso = () => {
    if (step && !step.done && completo) {
      step.onComplete();
      return ` ${step.label} marcado como completado.`;
    }
    return "";
  };

  const copiar = async () => {
    const ok = await copyText(comunicadoTextoPlano(comunicado, valores, opciones));
    if (!ok) {
      setStatus("No se pudo copiar. Seleccioná el texto y copialo a mano.");
      return;
    }
    recordarEscuela();
    setStatus(`Mensaje copiado.${marcarPaso()}`);
  };

  // jsPDF se carga recién al descargar, para no sumar peso a la vista Protocolos
  const descargar = async () => {
    setBusy(true);
    try {
      const [{ createComunicadoPdf }, icono] = await Promise.all([import("../../lib/comunicadoPdf"), loadIcon(ejeIconSrc(comunicado.pdf.eje))]);
      createComunicadoPdf(comunicado, valores, { icono, opciones }).save(comunicado.filename);
      recordarEscuela();
      setStatus(`PDF descargado: ${comunicado.filename}.${marcarPaso()}`);
    } catch {
      setStatus("No se pudo generar el PDF. Probá de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  const setValor = (campo) => (event) => {
    editadosRef.current.add(campo);
    setValores((previous) => ({ ...previous, [campo]: event.target.value }));
  };

  // Input de un campo dentro del texto; si no entra en el renglón, pasa solo a la línea siguiente
  const campoInput = (campo, key) => {
    const config = comunicado.campos[campo];
    const valor = valores[campo] ?? "";
    if (config.tipo === "fecha") {
      return (
        <input
          key={key}
          id={`${baseId}-${campo}`}
          type="date"
          aria-label={config.label}
          value={valor}
          onChange={setValor(campo)}
          className={`${INPUT_EN_TEXTO} w-auto`}
        />
      );
    }
    return (
      <input
        key={key}
        id={`${baseId}-${campo}`}
        type="text"
        autoComplete="off"
        aria-label={config.label}
        placeholder={config.placeholder}
        value={valor}
        onChange={setValor(campo)}
        // Ancho según lo escrito
        size={Math.max(config.placeholder.length, valor.length) + 1}
        className={INPUT_EN_TEXTO}
      />
    );
  };

  // Texto con los inputs en el lugar de cada `{{campo}}`
  const conCampos = (texto) =>
    splitCampos(texto).map((tramo, index) => (tramo.campo ? campoInput(tramo.campo, index) : <span key={index}>{tramo.texto}</span>));

  // Interruptor de un ítem opcional ("Incluir esta acción"); apagado, el ítem no va en pantalla, copia ni PDF
  const interruptor = (item, incluido) => (
    <button
      type="button"
      role="switch"
      aria-checked={incluido}
      aria-label={`${item.opcional.label}: ${item.texto}`}
      onClick={() => setOpciones((previous) => ({ ...previous, [item.opcional.id]: !incluido }))}
      className="mt-1 inline-flex min-h-10 flex-wrap items-center gap-2 rounded-md text-left text-sm font-semibold text-ds-navy-900 focus-visible:shadow-ds-focus focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-10 shrink-0 rounded-full border-2 border-ds-navy-900 transition-colors motion-reduce:transition-none ${
          incluido ? "bg-ds-navy-900" : "bg-white"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full transition-transform motion-reduce:transition-none ${
            incluido ? "translate-x-4 bg-white" : "bg-ds-navy-900"
          }`}
        />
      </span>
      {item.opcional.label}
      {incluido ? null : <span className="font-normal text-ds-n-700">(no se incluye en el mensaje)</span>}
    </button>
  );

  const renderBloque = (bloque, index) => {
    switch (bloque.tipo) {
      case "parrafo":
        return (
          <p key={index} className={bloque.negrita ? "text-base font-bold leading-7 text-ds-navy-900" : PARRAFO}>
            {conCampos(bloque.texto)}
          </p>
        );
      case "lista":
        // Ítems como párrafos, sin viñetas
        return bloque.items.map((item, itemIndex) => {
          const incluido = !item.opcional || opciones[item.opcional.id] !== false;
          return (
            <div key={`${index}-${itemIndex}`} className="md:pl-6">
              {incluido ? (
                <p className={PARRAFO}>
                  {item.titulo ? <strong className="font-bold text-ds-navy-900">{item.titulo}</strong> : null}
                  {item.titulo ? " " : null}
                  {conCampos(item.texto)}
                </p>
              ) : null}
              {item.opcional ? interruptor(item, incluido) : null}
            </div>
          );
        });
      case "firma":
        // La firma manuscrita es solo una línea: no es un input y no va en la copia
        return (
          <div key={index} className="!mt-6 space-y-2">
            {bloque.filas.map((fila, filaIndex) => (
              <p key={filaIndex} className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-base leading-7 text-ds-n-900">
                {fila.map((campo) => (
                  <span key={campo.label} className="inline-flex max-w-full flex-wrap items-baseline">
                    <strong className="font-bold text-ds-navy-900">{campo.label}</strong>
                    {campo.manuscrita ? (
                      <>
                        <span aria-hidden="true" className="ml-2 inline-block h-5 w-40 border-b-2 border-ds-n-300" />
                        <span className="sr-only">línea para firmar a mano</span>
                      </>
                    ) : (
                      campoInput(campo.campo, campo.campo)
                    )}
                  </span>
                ))}
              </p>
            ))}
          </div>
        );
      case "cierre":
        return (
          <p key={index} className={`text-base leading-6 text-ds-n-900 ${bloque.espacioAntes > 0 ? "!mt-6" : ""}`}>
            {bloque.lineas.map((linea, lineaIndex) => (
              <span key={lineaIndex} className={`block ${linea.negrita ? "font-bold text-ds-navy-900" : ""}`}>
                {conCampos(linea.texto)}
              </span>
            ))}
          </p>
        );
      default:
        return null;
    }
  };

  return (
    <div>
      <article aria-labelledby={`${baseId}-titulo`} className="rounded-lg border border-ds-n-200 bg-white px-4 py-5 md:px-7 md:py-6">
        <h5
          id={`${baseId}-titulo`}
          className="border-b-2 pb-2 text-center text-lg font-bold uppercase leading-7 tracking-[0.04em] text-ds-navy-900"
          style={{ borderBottomColor: accentColor }}
        >
          {comunicado.titulo ?? comunicado.tituloPantalla}
        </h5>
        <p className="mt-4 text-base font-bold leading-7 text-ds-n-900">{comunicado.saludo}</p>
        <div className="mt-2 space-y-3">{comunicado.bloques.map(renderBloque)}</div>
      </article>

      {comunicado.avisoIncompleto && !completo ? <p className="mt-3 text-sm leading-5 text-ds-amber-800">{comunicado.avisoIncompleto}</p> : null}

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={copiar} className={SECONDARY_BUTTON}>
          <Copy size={20} strokeWidth={2} aria-hidden="true" />
          Copiar mensaje
        </button>
        <button type="button" onClick={descargar} disabled={busy} className={`${PRIMARY_BUTTON} disabled:opacity-50`}>
          <Download size={20} strokeWidth={2} aria-hidden="true" />
          Descargar PDF
        </button>
      </div>

      <p role="status" aria-live="polite" className={status ? "mt-3 text-sm font-semibold leading-5 text-ds-navy-900" : "sr-only"}>
        {status}
      </p>

      {/* Mismo aviso que el Anexo I: el paso se marca al copiar o descargar con los datos completos */}
      {step && !step.done && completo ? (
        <p className="mt-3 flex gap-3 rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-4 text-sm font-semibold leading-[22px] text-ds-green-800 md:text-base md:leading-6">
          <CircleCheck size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
          Datos completos: al copiar o descargar, el {step.label.toLowerCase()} se marca como completado.
        </p>
      ) : null}
    </div>
  );
}
