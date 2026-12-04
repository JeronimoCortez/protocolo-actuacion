import { DocumentSearchField, SearchResultsBar } from "./DocumentSearch";

const PRINT_FOOTER = "Marco Teórico · Protocolo de Actuación";

function cssString(value) {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

// Página A4 al imprimir con Ctrl+P: título del documento arriba, pie y número de página abajo
function PrintPageStyle({ title }) {
  const font = `9pt "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const css = `@media print { @page { size: A4; margin: 18mm 16mm 20mm;
    @top-left { content: ${cssString(title)}; font: ${font}; color: #444; }
    @bottom-left { content: ${cssString(PRINT_FOOTER)}; font: ${font}; color: #444; }
    @bottom-right { content: counter(page); font: ${font}; color: #444; } } }`;
  return <style>{css}</style>;
}

// Barra de herramientas + grilla [índice 300px | artículo]; el artículo mantiene un ancho de lectura acotado.
// En mobile las acciones van arriba (Mobile-01). `backLink` (páginas por eje) va sobre la barra.
// El margen inferior (120px mobile / 96px desktop) reserva lugar para Emergencia y Volver arriba.
export default function DocumentLayout({ actions, articleId, index = null, backLink = null, searchSuggestions = [], printTitle, children }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-[120px] pt-4 md:px-10 md:pb-24 md:pt-6 xl:px-20 print:p-0">
      <PrintPageStyle title={printTitle} />
      <div className="print:hidden">
        {backLink ? <div className="mb-3">{backLink}</div> : null}
        <div className="flex flex-col-reverse gap-3 xl:flex-row xl:items-center xl:justify-between">
          <DocumentSearchField />
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:justify-end">{actions}</div>
        </div>
        <SearchResultsBar suggestions={searchSuggestions} />
      </div>

      <div className="mt-8 grid items-start xl:mt-10 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-x-[88px] print:mt-0 print:block">
        <div className="hidden self-stretch xl:block print:hidden">
          <div id="marco-teorico-indice" className="sticky top-[calc(var(--header-h)+var(--mt-compact-h)+16px)]">
            {index}
          </div>
        </div>
        <div className="min-w-0 max-w-[760px] print:max-w-none">
          {/* Solo en papel: el título del documento encabeza la versión lineal (la banda no se imprime) */}
          <p aria-hidden="true" className="mb-6 hidden text-2xl font-bold leading-8 print:block">
            {printTitle}
          </p>
          <article id={articleId}>{children}</article>
        </div>
      </div>
    </div>
  );
}
