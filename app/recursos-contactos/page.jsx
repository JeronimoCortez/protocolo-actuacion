"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookUser, MapPin, Search } from "lucide-react";
import Header from "../components/Header";
import Breadcrumbs from "../components/Breadcrumbs";
import { navItems } from "../data/home";
import FloatingEmergencyFab from "../components/FloatingEmergencyFab";
import ContactsCompactBar, { COMPACT_BAR_SCROLL_MARGIN, useScrolledPast } from "../components/recursos-contactos/ContactsCompactBar";
import ContactResults, { sliceResultsView } from "../components/recursos-contactos/ContactResults";
import ContactSearchField from "../components/recursos-contactos/ContactSearchField";
import ContactsPrintTable from "../components/recursos-contactos/ContactsPrintTable";
import DepartmentCombobox from "../components/recursos-contactos/DepartmentCombobox";
import DepartmentPicker from "../components/recursos-contactos/DepartmentPicker";
import FilterChip from "../components/recursos-contactos/FilterChip";
import ResultsBar from "../components/recursos-contactos/ResultsBar";
import { CONTACTS_PAGE_SIZE, ContactGridSkeleton, LoadMore, NoResults } from "../components/recursos-contactos/ResultsStates";
import ViewSegmentedControl from "../components/recursos-contactos/ViewSegmentedControl";
import {
  buildSearchKeywords,
  prepareFlexibleSearchIndex,
  searchFlexibleIndex,
} from "../lib/flexibleSearch";
import {
  DATOS_INTERES_LABEL,
  DEPARTMENT_SOURCES,
  getDepartmentOptions,
  groupContactsByCategory,
  groupContactsByInitial,
  normalizeDepartmentContacts,
  normalizeInteresContacts,
  sortByName,
} from "../lib/contactos";

function findContactsByQuery(searchableContacts, query) {
  return searchFlexibleIndex(searchableContacts, query);
}

const ORDER_LABELS = { relevance: "Relevancia", az: "A–Z", za: "Z–A" };
const LIST_ORDER_OPTIONS = ["az", "za"].map((value) => ({ value, label: ORDER_LABELS[value] }));
const SEARCH_ORDER_OPTIONS = ["relevance", "az", "za"].map((value) => ({ value, label: ORDER_LABELS[value] }));

function contactsLabel(count) {
  return `${count} contacto${count === 1 ? "" : "s"}`;
}

function PageHero() {
  return (
    <section className="bg-ds-navy-900 print:hidden">
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-7 pt-5 md:px-10 md:pb-10 md:pt-6 xl:px-20">
        <Breadcrumbs items={[{ label: "Recursos y contactos" }]} />
        <div className="mt-4 flex items-center gap-3 md:mt-[18px] md:gap-5">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--ds-eje-6)] text-white md:h-16 md:w-16"
          >
            <BookUser className="h-7 w-7 md:h-9 md:w-9" strokeWidth={2} />
          </span>
          <h1 className="text-[28px] font-bold leading-8 tracking-normal text-white md:text-4xl md:leading-10">Recursos y contactos</h1>
        </div>
        <p className="mt-3 max-w-[70ch] text-base leading-6 text-ds-n-200 md:mt-4 md:text-[17px] md:leading-[26px]">
          Filtrá por datos de interés o por departamento. Cada tarjeta muestra un número o enlace principal y el resto de la información en desplegable.
        </p>
      </div>
    </section>
  );
}

// Mobile: etiquetas solo para lectores de pantalla; desde md, visibles sobre cada campo
const FIELD_LABEL_CLASS = "sr-only md:not-sr-only md:mb-2 md:block md:text-sm md:font-bold md:leading-5 md:text-ds-navy-900";
const CONTENT_CLASS = "mx-auto w-full max-w-[1440px] space-y-6 px-4 pt-4 md:px-10 md:pt-6 xl:px-20 print:max-w-none print:p-0";
const PANEL_CLASS = "md:rounded-lg md:border md:border-ds-n-200 md:bg-white md:p-5 print:hidden";
// Mobile: 120px abajo para que "Volver arriba" y Emergencia no tapen la última tarjeta
const MAIN_CLASS = "w-full bg-ds-navy-50 pb-[120px] md:pb-12 print:bg-white print:pb-0";
const noop = () => {};

// Estado de carga (fallback de Suspense): misma estructura, controles deshabilitados y esqueletos del alto real.
function RecursosContactosLoading() {
  return (
    <>
      <Header navItems={navItems} />
      <main id="recursos-contactos-main" className={MAIN_CLASS}>
        <PageHero />
        <div className={CONTENT_CLASS}>
          <section aria-label="Filtros de contactos" className={PANEL_CLASS}>
            <fieldset disabled className="flex flex-col gap-3 md:flex-row md:items-start md:gap-6">
              <div className="md:w-[400px] md:shrink-0">
                <p id="contact-view-label-carga" className={FIELD_LABEL_CLASS}>
                  Ver
                </p>
                <ViewSegmentedControl value="interes" onChange={noop} labelledBy="contact-view-label-carga" />
              </div>
              <div className="min-w-0 md:flex-1">
                <ContactSearchField id="contact-search-carga" labelClassName={FIELD_LABEL_CLASS} value="" onValueChange={noop} onSubmit={noop} onEscape={noop} />
              </div>
            </fieldset>
          </section>
          <section aria-busy="true" aria-label="Contactos" className="space-y-5 print:hidden">
            <ResultsBar title="Cargando contactos…" subtitle={DATOS_INTERES_LABEL} orderOptions={LIST_ORDER_OPTIONS} order="az" onOrderChange={noop} busy />
            <ContactGridSkeleton count={6} />
          </section>
        </div>
        <div className="print:hidden">
          <FloatingEmergencyFab showBackToTop />
        </div>
      </main>
    </>
  );
}

function RecursosContactosPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [activeFilter, setActiveFilter] = useState("interes");
  // "" = Por departamento sin elegir: no se listan contactos, se muestra la grilla de departamentos
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [isDepartmentSheetOpen, setIsDepartmentSheetOpen] = useState(false);
  const departmentTriggerRef = useRef(null);
  const panelSearchInputRef = useRef(null);
  const departmentOptions = useMemo(() => getDepartmentOptions(), []);
  const [openContactId, setOpenContactId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
  const [selectedSearchContactId, setSelectedSearchContactId] = useState("");
  const [isSearchPreviewOpen, setIsSearchPreviewOpen] = useState(false);
  // Dónde se muestra la vista previa: "panel" o "compacto" (los dos buscadores comparten el mismo estado)
  const [previewSurface, setPreviewSurface] = useState("panel");
  const filterPanelRef = useRef(null);
  const isCompactBarVisible = useScrolledPast(filterPanelRef);
  // Orden de las listas (Datos de interés / Por departamento) y de la búsqueda global (por relevancia por defecto)
  const [listOrder, setListOrder] = useState("az");
  const [searchOrder, setSearchOrder] = useState("relevance");
  // Carga progresiva: cuántos contactos se muestran para la vista actual (se reinicia al cambiar de vista)
  const [pageState, setPageState] = useState({ key: "", limit: CONTACTS_PAGE_SIZE });
  const [pendingFocusId, setPendingFocusId] = useState("");

  const contactosInteres = useMemo(() => normalizeInteresContacts(), []);
  const contactosDepartamento = useMemo(() => normalizeDepartmentContacts(), []);
  const allContacts = useMemo(() => [...contactosInteres, ...contactosDepartamento], [contactosInteres, contactosDepartamento]);
  const searchableContacts = useMemo(
    () =>
      prepareFlexibleSearchIndex(allContacts, (contact) => ({
        primary: contact.name,
        secondary: `${contact.subtitle} ${contact.primaryAccess.label}`,
        keywords: buildSearchKeywords(contact.details, contact.subtitle, contact.primaryAccess?.kind),
      })),
    [allContacts]
  );
  const searchPreviewResults = useMemo(
    () => findContactsByQuery(searchableContacts, searchInput).slice(0, 8),
    [searchableContacts, searchInput]
  );
  const appliedSearchResults = useMemo(
    () => findContactsByQuery(searchableContacts, appliedSearchQuery),
    [appliedSearchQuery, searchableContacts]
  );

  const visibleContacts = useMemo(() => {
    if (selectedSearchContactId) {
      return allContacts.filter((contact) => contact.id === selectedSearchContactId);
    }
    if (appliedSearchQuery.trim()) return appliedSearchResults;
    if (activeFilter === "interes") return contactosInteres;
    return contactosDepartamento.filter((contact) => contact.department.id === selectedDepartment);
  }, [
    activeFilter,
    allContacts,
    appliedSearchQuery,
    appliedSearchResults,
    contactosDepartamento,
    contactosInteres,
    selectedDepartment,
    selectedSearchContactId,
  ]);

  // Título de la tabla impresa / PDF: "Contactos · {filtro activo}"
  const printTitle = useMemo(() => {
    let filter;
    if (selectedSearchContactId) filter = "Contacto seleccionado";
    else if (appliedSearchQuery.trim()) filter = `Búsqueda “${appliedSearchQuery.trim()}”`;
    else if (activeFilter === "interes") filter = DATOS_INTERES_LABEL;
    else filter = DEPARTMENT_SOURCES.find((d) => d.id === selectedDepartment)?.label ?? "Por departamento";
    return `Contactos · ${filter}`;
  }, [activeFilter, appliedSearchQuery, selectedDepartment, selectedSearchContactId]);

  useEffect(() => {
    const headerSearch = String(searchParams.get("search") ?? "").trim();
    if (!headerSearch) return;

    setSearchInput(headerSearch);
    setAppliedSearchQuery(headerSearch);
    setSelectedSearchContactId("");
    setOpenContactId("");
    setIsSearchPreviewOpen(false);

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("search");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const applyGlobalSearch = () => {
    const query = searchInput.trim();
    if (!query) {
      setAppliedSearchQuery("");
      setSelectedSearchContactId("");
      setOpenContactId("");
      setIsSearchPreviewOpen(false);
      return;
    }

    setAppliedSearchQuery(query);
    setSelectedSearchContactId("");
    setOpenContactId("");
    setIsSearchPreviewOpen(false);
  };

  const clearAppliedSearch = () => {
    setAppliedSearchQuery("");
    setSelectedSearchContactId("");
    setIsSearchPreviewOpen(false);
  };

  const handleSelectPreviewContact = (contact) => {
    setSearchInput(contact.name);
    setAppliedSearchQuery("");
    setSelectedSearchContactId(contact.id);
    setOpenContactId(contact.id);
    setIsSearchPreviewOpen(false);
  };

  const handleViewChange = (nextView) => {
    setActiveFilter(nextView);
    clearAppliedSearch();
    setOpenContactId("");
  };

  const handleSearchValueChange = (surface) => (nextValue) => {
    setSearchInput(nextValue);
    setPreviewSurface(surface);
    setIsSearchPreviewOpen(true);
    if (!nextValue.trim()) {
      setAppliedSearchQuery("");
      setSelectedSearchContactId("");
      setOpenContactId("");
      setIsSearchPreviewOpen(false);
    }
  };

  const buildSearchFieldProps = (surface) => ({
    value: searchInput,
    onValueChange: handleSearchValueChange(surface),
    onFocus: () => {
      setPreviewSurface(surface);
      if (searchInput.trim()) setIsSearchPreviewOpen(true);
    },
    onSubmit: applyGlobalSearch,
    onEscape: () => setIsSearchPreviewOpen(false),
    previewOpen: isSearchPreviewOpen && previewSurface === surface,
    previewResults: searchPreviewResults,
    onSelectPreview: handleSelectPreviewContact,
  });

  const handleDepartmentChange = (departmentId) => {
    setSelectedDepartment(departmentId);
    clearAppliedSearch();
    setOpenContactId("");
  };

  // Desde la grilla: la grilla desaparece, así que el foco pasa al selector (que ya muestra el elegido)
  const handlePickDepartmentFromGrid = (departmentId) => {
    handleDepartmentChange(departmentId);
    requestAnimationFrame(() => departmentTriggerRef.current?.focus());
  };

  const removeDepartmentFilter = () => {
    setSelectedDepartment("");
    setOpenContactId("");
    departmentTriggerRef.current?.focus();
  };

  const removeSearchFilter = () => {
    setSearchInput("");
    setAppliedSearchQuery("");
    setSelectedSearchContactId("");
    setOpenContactId("");
    setIsSearchPreviewOpen(false);
    panelSearchInputRef.current?.focus();
  };

  const applySuggestedSearch = (term) => {
    setSearchInput(term);
    setAppliedSearchQuery(term);
    setSelectedSearchContactId("");
    setOpenContactId("");
    setIsSearchPreviewOpen(false);
  };

  const isDepartmentView = activeFilter === "departamento";
  const isGlobalSearchView = Boolean(appliedSearchQuery.trim() || selectedSearchContactId);
  const selectedDepartmentLabel = departmentOptions.find((option) => option.id === selectedDepartment)?.label ?? "";
  const searchChipText = appliedSearchQuery.trim() || (selectedSearchContactId ? searchInput.trim() : "");
  const showDepartmentChip = isDepartmentView && Boolean(selectedDepartmentLabel);
  const showDepartmentPicker = isDepartmentView && !selectedDepartment && !appliedSearchQuery.trim() && !selectedSearchContactId;
  const fieldLabelClassName = FIELD_LABEL_CLASS;

  // Vista ordenada: búsqueda global → lista plana (relevancia o A–Z/Z–A); Datos de interés → destacados + letras;
  // Por departamento → categorías con A–Z dentro de cada grupo.
  const activeOrder = isGlobalSearchView ? searchOrder : listOrder;
  const direction = activeOrder === "za" ? "desc" : "asc";
  const resultsView = useMemo(() => {
    if (isGlobalSearchView) {
      const items = activeOrder === "relevance" ? visibleContacts : sortByName(visibleContacts, direction);
      return { featured: [], groups: [{ id: "resultados", kind: "flat", title: "", contacts: items }] };
    }
    if (activeFilter === "interes") {
      const { featured, groups } = groupContactsByInitial(visibleContacts, { direction });
      return {
        featured,
        groups: groups.map((group) => ({
          id: `letra-${group.letter === "#" ? "otros" : group.letter}`,
          kind: "letter",
          title: group.letter,
          contacts: group.contacts,
        })),
      };
    }
    const { featured, groups } = groupContactsByCategory(visibleContacts, { direction });
    return {
      featured,
      groups: groups.map((group, index) => ({ id: `categoria-${index}`, kind: "category", title: group.category, contacts: group.contacts })),
    };
  }, [activeFilter, activeOrder, direction, isGlobalSearchView, visibleContacts]);

  const orderedContacts = useMemo(
    () => [...resultsView.featured, ...resultsView.groups.flatMap((group) => group.contacts)],
    [resultsView]
  );
  const totalResults = orderedContacts.length;
  const listKey = [activeFilter, selectedDepartment, appliedSearchQuery, selectedSearchContactId, activeOrder].join("|");
  const visibleLimit = pageState.key === listKey ? pageState.limit : CONTACTS_PAGE_SIZE;
  const shownCount = Math.min(visibleLimit, totalResults);
  const slicedView = useMemo(() => sliceResultsView(resultsView, visibleLimit), [resultsView, visibleLimit]);

  const loadMore = () => {
    setPendingFocusId(orderedContacts[shownCount]?.id ?? "");
    setPageState({ key: listKey, limit: visibleLimit + CONTACTS_PAGE_SIZE });
  };

  // Al cargar más, el foco pasa a la primera tarjeta nueva
  useEffect(() => {
    if (!pendingFocusId) return;
    const card = document.querySelector(`[data-contact-id="${CSS.escape(pendingFocusId)}"]`);
    card?.focus();
    setPendingFocusId("");
  }, [pendingFocusId, slicedView]);

  const orderLabel = ORDER_LABELS[activeOrder];
  const queryText = appliedSearchQuery.trim();
  let resultsTitle;
  let resultsSubtitle;
  if (selectedSearchContactId) {
    resultsTitle = "1 contacto seleccionado";
    resultsSubtitle = "Elegido desde la vista previa del buscador";
  } else if (queryText) {
    resultsTitle = `${contactsLabel(totalResults)} para “${queryText}”`;
    resultsSubtitle = `Resultados en todos los contactos${totalResults ? ` · ${activeOrder === "relevance" ? "por relevancia" : orderLabel}` : ""}`;
  } else if (activeFilter === "interes") {
    resultsTitle = `${contactsLabel(totalResults)} ${totalResults === 1 ? "encontrado" : "encontrados"}`;
    resultsSubtitle = `${DATOS_INTERES_LABEL} · destacados primero, luego ${orderLabel}`;
  } else {
    resultsTitle = `${contactsLabel(totalResults)} en ${selectedDepartmentLabel}`;
    resultsSubtitle = `${selectedDepartmentLabel} · agrupados por categoría, ${orderLabel} dentro de cada grupo`;
  }

  return (
    <>
      <Header navItems={navItems} />

      <main id="recursos-contactos-main" className={MAIN_CLASS}>
        <PageHero />

        <ContactsCompactBar
          visible={isCompactBarVisible}
          view={activeFilter}
          onViewChange={handleViewChange}
          searchFieldProps={buildSearchFieldProps("compacto")}
          contacts={orderedContacts}
          printTitle={printTitle}
        />

        <div className={`${CONTENT_CLASS} ${COMPACT_BAR_SCROLL_MARGIN}`}>
        <section ref={filterPanelRef} aria-label="Filtros de contactos" className={PANEL_CLASS}>
          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:gap-6">
            <div className="md:w-[400px] md:shrink-0">
              <p id="contact-view-label" className={fieldLabelClassName}>
                Ver
              </p>
              <ViewSegmentedControl value={activeFilter} onChange={handleViewChange} labelledBy="contact-view-label" />
              <p className="mt-2 hidden text-sm leading-5 text-ds-n-700 md:block">
                {isDepartmentView ? "Buscar organismos según el departamento." : "Ver todos los contactos de referencia general."}
              </p>
            </div>

            {isDepartmentView ? (
              <div className="md:w-[300px] md:shrink-0">
                <DepartmentCombobox
                  id="department-select"
                  labelClassName={fieldLabelClassName}
                  options={departmentOptions}
                  value={selectedDepartment}
                  onChange={handleDepartmentChange}
                  triggerRef={departmentTriggerRef}
                  onSheetOpenChange={setIsDepartmentSheetOpen}
                />
              </div>
            ) : null}

            <div className="min-w-0 md:min-w-[280px] md:flex-1">
              <ContactSearchField
                {...buildSearchFieldProps("panel")}
                id="contact-search"
                labelClassName={fieldLabelClassName}
                inputRef={panelSearchInputRef}
              />
              {selectedSearchContactId ? (
                <p className="mt-2 text-sm leading-5 text-ds-n-700">Mostrando un contacto seleccionado desde la vista previa.</p>
              ) : appliedSearchQuery.trim() ? (
                <p className="mt-2 text-sm leading-5 text-ds-n-700">Mostrando todos los resultados de la búsqueda global.</p>
              ) : null}
            </div>
          </div>

          {showDepartmentChip || searchChipText ? (
            <ul aria-label="Filtros activos" className="mt-3 flex flex-wrap items-center gap-2 md:mt-5">
              {showDepartmentChip ? (
                <FilterChip
                  icon={MapPin}
                  prefix="Departamento:"
                  text={selectedDepartmentLabel}
                  removeLabel={`Quitar filtro Departamento: ${selectedDepartmentLabel}`}
                  onRemove={removeDepartmentFilter}
                />
              ) : null}
              {searchChipText ? (
                <FilterChip
                  icon={Search}
                  prefix="Búsqueda:"
                  text={`“${searchChipText}”`}
                  removeLabel={`Quitar filtro Búsqueda: ${searchChipText}`}
                  onRemove={removeSearchFilter}
                />
              ) : null}
            </ul>
          ) : null}
        </section>

        {showDepartmentPicker ? (
          <div className="print:hidden">
            <DepartmentPicker options={departmentOptions} onPick={handlePickDepartmentFromGrid} />
          </div>
        ) : (
        <section aria-label="Contactos" className="space-y-5 print:hidden">
          <ResultsBar
            title={resultsTitle}
            subtitle={resultsSubtitle}
            liveText={resultsTitle}
            orderOptions={isGlobalSearchView ? SEARCH_ORDER_OPTIONS : LIST_ORDER_OPTIONS}
            order={activeOrder}
            onOrderChange={isGlobalSearchView ? setSearchOrder : setListOrder}
            contacts={orderedContacts}
            printTitle={printTitle}
          />

          {totalResults ? (
            <>
              <ContactResults
                view={slicedView}
                openContactId={openContactId}
                onToggle={(contactId) => setOpenContactId((previous) => (previous === contactId ? "" : contactId))}
                showCategory={isGlobalSearchView}
              />
              {totalResults > CONTACTS_PAGE_SIZE ? <LoadMore shown={shownCount} total={totalResults} onLoadMore={loadMore} /> : null}
            </>
          ) : (
            <NoResults
              query={queryText}
              totalContacts={allContacts.length}
              onClear={removeSearchFilter}
              onSuggest={applySuggestedSearch}
            />
          )}
        </section>
        )}

        <ContactsPrintTable contacts={orderedContacts} title={printTitle} />
        </div>
        {/* Con la hoja de departamentos abierta (mobile) el botón de Emergencia se oculta */}
        <div hidden={isDepartmentSheetOpen} className="print:hidden">
          <FloatingEmergencyFab showBackToTop />
        </div>
      </main>
    </>
  );
}

export default function RecursosContactosPage() {
  return (
    <Suspense fallback={<RecursosContactosLoading />}>
      <RecursosContactosPageContent />
    </Suspense>
  );
}
