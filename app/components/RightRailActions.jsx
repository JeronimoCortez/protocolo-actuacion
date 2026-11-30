const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[0.5px] focus-visible:outline-ds-blue-600";

export default function RightRailActions() {
  return (
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Acciones de gestión">
      <button
        className={`h-14 w-full rounded-md bg-ds-navy-900 px-4 text-base font-semibold text-white transition-[background-color,box-shadow] duration-150 hover:bg-ds-navy-800 hover:shadow-ds-card ${FOCUS_RING}`}
        type="button"
      >
        Carga para directivo
      </button>

      <button
        className={`h-14 w-full rounded-md border-2 border-ds-navy-900 bg-white px-4 text-base font-semibold text-ds-navy-900 transition-colors duration-150 hover:bg-ds-navy-100 ${FOCUS_RING}`}
        type="button"
      >
        Comité de crisis
      </button>
    </section>
  );
}
