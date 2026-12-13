import { Download, Eye, FilePen } from "lucide-react";

// Botones de 48px de alto compartidos por la tarjeta y el pie del visor
export const PRIMARY_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-5 text-sm font-bold text-white transition-colors hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none md:text-base";
export const SECONDARY_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-5 text-sm font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none md:text-base";

const CHIP = "inline-flex h-7 items-center rounded-[4px] bg-ds-navy-100 px-2.5 text-xs font-semibold text-ds-navy-900";

export function paginasLabel(paginas) {
  return `${paginas} página${paginas === 1 ? "" : "s"}`;
}

// Portada del PDF (decorativa: el título del anexo ya está en la tarjeta)
function Cover({ anexo, className }) {
  return (
    <img
      src={anexo.portada}
      alt=""
      width={794}
      height={1123}
      loading="lazy"
      decoding="async"
      className={`block rounded-[3px] bg-white object-cover shadow-ds-card-sm ${className}`}
    />
  );
}

function PdfTag({ className = "" }) {
  return (
    <span
      className={`absolute rounded-[4px] bg-ds-navy-900 font-bold uppercase leading-none tracking-[0.04em] text-white ${className}`}
      aria-hidden="true"
    >
      PDF
    </span>
  );
}

function Chips({ anexo }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Datos del archivo">
      <li className={CHIP}>{paginasLabel(anexo.paginas)}</li>
    </ul>
  );
}

export default function AnexoCard({ anexo, onView, onFillForm }) {
  const titleId = `${anexo.id}-titulo`;

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col overflow-hidden rounded-lg border border-ds-n-200 bg-white"
    >
      <div className="h-[5px] shrink-0" style={{ backgroundColor: anexo.accent }} aria-hidden="true" />

      {/* Desktop: miniatura a lo ancho de la tarjeta */}
      <div className="relative hidden aspect-[16/7] overflow-hidden lg:block">
        <img
          src={anexo.banner}
          alt={`Portada del Anexo ${anexo.numero}: ${anexo.titulo}`}
          width={1600}
          height={700}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <PdfTag className="right-4 top-4 px-2 py-1.5 text-xs" />
      </div>

      <div className="flex flex-1 flex-col p-4 lg:p-6">
        <div className="flex items-start gap-4">
          {/* Mobile: miniatura de 78×100 a la izquierda */}
          <div className="relative flex h-[100px] w-[78px] shrink-0 items-center justify-center rounded-md bg-ds-navy-100 lg:hidden">
            <Cover anexo={anexo} className="h-[86px] w-[61px]" />
            <PdfTag className="right-1 top-1 px-1 py-[3px] text-[9px]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-navy-700">Anexo {anexo.numero}</p>
            <h3 id={titleId} className="mt-1.5 text-lg font-bold leading-6 text-ds-navy-900 lg:text-xl lg:leading-7">
              {anexo.titulo}
            </h3>
            <div className="mt-3 lg:hidden">
              <Chips anexo={anexo} />
            </div>
          </div>
        </div>

        <p className="mt-3 text-sm leading-[22px] text-ds-n-700 lg:text-base lg:leading-6">{anexo.descripcion}</p>
        <div className="mt-4 hidden lg:block">
          <Chips anexo={anexo} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 pt-0 lg:mt-auto lg:pt-6">
          <button
            type="button"
            onClick={(event) => onView(anexo, event.currentTarget)}
            className={PRIMARY_BUTTON}
            aria-label={`Visualizar Anexo ${anexo.numero}`}
          >
            <Eye size={20} strokeWidth={2} aria-hidden="true" />
            Visualizar
          </button>
          {/* Con formulario online, "Descargar" abre el formulario; el PDF en blanco se baja desde ahí */}
          {anexo.formulario ? (
            <button
              type="button"
              onClick={(event) => onFillForm(anexo, event.currentTarget)}
              className={SECONDARY_BUTTON}
              aria-label={`Completar y descargar Anexo ${anexo.numero}`}
            >
              <FilePen size={20} strokeWidth={2} aria-hidden="true" />
              Descargar
            </button>
          ) : (
            <a
              href={anexo.href}
              download={anexo.archivo}
              className={SECONDARY_BUTTON}
              aria-label={`Descargar Anexo ${anexo.numero} (PDF, ${anexo.peso})`}
            >
              <Download size={20} strokeWidth={2} aria-hidden="true" />
              Descargar
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
