"use client";

import { useEffect, useRef } from "react";
import { List, Search, X } from "lucide-react";
import DownloadMarcoTeoricoPdfButton from "../DownloadMarcoTeoricoPdfButton";
import PrintSectionButton from "../PrintSectionButton";
import FloatingEmergencyFab from "../FloatingEmergencyFab";
import Sheet from "../protocolos/Sheet";
import { DocumentSearchField } from "./DocumentSearch";
import { ExpandAllButton, IndexFooterLink, IndexTree, PART_TWO_LINK, ReadingProgressBar, useIndexTreeState } from "./DocumentIndex";
import { scrollToHeading, useReading } from "./ReadingContext";
import { useDocumentSearch } from "./SearchContext";

const INDEX_SHEET_TITLE_ID = "marco-teorico-indice-hoja-titulo";
const INDEX_BUTTON_ID = "marco-teorico-indice-boton";

function MobileIndexSheet({ tree, footerLink }) {
  const { progress, indexSheetOpen, closeIndexSheet } = useReading();
  const state = useIndexTreeState(tree);

  // Cierra la hoja (devuelve el foco al botón "Índice") y, ya sin el bloqueo de scroll, va a la sección
  const handleNavigate = (id) => {
    closeIndexSheet();
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollToHeading(id)));
  };

  return (
    <Sheet
      open={indexSheetOpen}
      onClose={closeIndexSheet}
      titleId={INDEX_SHEET_TITLE_ID}
      title="Índice"
      widthClassName="md:max-w-[480px]"
      // En mobile el botón queda a la izquierda del FAB de Emergencia, que se mantiene por encima de la hoja
      footer={<IndexFooterLink link={footerLink} className="justify-center gap-3 max-md:mr-[68px] [&>svg]:order-first" />}
    >
      <div className="px-5 md:px-7">
        <ReadingProgressBar progress={progress} />
        <div className="mt-4 flex justify-end">
          <ExpandAllButton state={state} />
        </div>
      </div>
      <nav aria-label="Índice del documento" className="px-2 pb-4 md:px-4">
        <IndexTree tree={tree} idPrefix="indice-hoja" state={state} onNavigate={handleNavigate} />
      </nav>
    </Sheet>
  );
}

// Barra fija bajo el header que aparece cuando la banda del título sale de la pantalla.
// xl+: marca, buscador y acciones completas; debajo de xl: botón "Índice" y acciones como iconos.
// Mobile/tablet: barra de búsqueda a todo el ancho bajo la barra compacta, abierta desde la lupa
function MobileSearchBar({ visible, onClose }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (visible) inputRef.current?.focus();
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 top-[calc(var(--header-h)+var(--mt-compact-h))] z-40 border-b border-ds-n-200 bg-white px-4 py-2 shadow-ds-card-sm md:px-10 xl:hidden print:hidden">
      <div className="flex items-center gap-2">
        <DocumentSearchField ref={inputRef} className="min-w-0 flex-1" compact onEscapeEmpty={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar búsqueda"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ds-navy-900 hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
        >
          <X size={22} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function CompactBar({ title, mark, tree, blocks, pdfTitle, pdfFilename, printSectionId, printLabel, footerLink = PART_TWO_LINK }) {
  const { progress, compactVisible, setIndexSheetOpen } = useReading();
  const { mobileSearchOpen, setMobileSearchOpen } = useDocumentSearch();
  const searchButtonRef = useRef(null);

  const closeMobileSearch = () => {
    setMobileSearchOpen(false);
    searchButtonRef.current?.focus();
  };

  return (
    <>
      <div
        inert={!compactVisible}
        aria-hidden={compactVisible ? undefined : true}
        className={`fixed inset-x-0 top-[var(--header-h)] z-40 h-[var(--mt-compact-h)] border-b print:hidden border-ds-n-200 bg-white shadow-ds-card-sm transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none ${
          compactVisible ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-[1440px] items-center gap-2 px-4 pb-[3px] md:px-10 xl:gap-5 xl:px-20 xl:pb-1">
          <div className="hidden min-w-0 items-center gap-2.5 xl:flex">
            {mark}
            <span className="truncate text-[17px] font-bold leading-6 text-ds-navy-900">{title}</span>
          </div>
          <div className="hidden xl:block">
            <DocumentSearchField className="w-[400px]" compact />
          </div>
          <div className="ml-auto hidden items-center gap-3 xl:flex">
            <DownloadMarcoTeoricoPdfButton blocks={blocks} title={pdfTitle} filename={pdfFilename} />
            <PrintSectionButton sectionId={printSectionId} title={pdfTitle} label={printLabel} />
          </div>

          <button
            id={INDEX_BUTTON_ID}
            type="button"
            onClick={() => setIndexSheetOpen(true)}
            aria-haspopup="dialog"
            className="flex h-11 items-center gap-2 rounded-md border-[1.5px] border-ds-n-300 bg-white px-3 text-[15px] font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none xl:hidden"
          >
            <List size={20} strokeWidth={2} aria-hidden="true" />
            Índice
          </button>
          <div className="ml-auto flex items-center gap-1.5 xl:hidden">
            <button
              ref={searchButtonRef}
              type="button"
              onClick={() => (mobileSearchOpen ? closeMobileSearch() : setMobileSearchOpen(true))}
              aria-label="Buscar en el documento"
              aria-expanded={mobileSearchOpen}
              className={`flex h-11 w-11 items-center justify-center rounded-md border-[1.5px] text-ds-navy-900 transition-colors focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none ${
                mobileSearchOpen ? "border-ds-navy-900 bg-ds-navy-100" : "border-ds-n-300 bg-white hover:bg-ds-navy-50"
              }`}
            >
              <Search size={20} strokeWidth={2} aria-hidden="true" />
            </button>
            <DownloadMarcoTeoricoPdfButton blocks={blocks} title={pdfTitle} filename={pdfFilename} variant="icon" />
            <PrintSectionButton sectionId={printSectionId} title={pdfTitle} label={printLabel} variant="icon" />
          </div>
        </div>
        {/* Progreso de lectura: 3px mobile / 4px desktop (el valor accesible está en el índice) */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] xl:h-1">
          <div className="h-full bg-ds-navy-900" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <MobileSearchBar visible={compactVisible && mobileSearchOpen} onClose={closeMobileSearch} />
      <MobileIndexSheet tree={tree} footerLink={footerLink} />
    </>
  );
}

// FAB de Emergencia con "Volver arriba"; mientras la hoja del índice está abierta queda por encima de ella.
export function MarcoTeoricoFab() {
  const { indexSheetOpen, closeIndexSheet } = useReading();
  return (
    <div className="print:hidden">
      <FloatingEmergencyFab showBackToTop raised={indexSheetOpen} onOpen={closeIndexSheet} />
    </div>
  );
}
