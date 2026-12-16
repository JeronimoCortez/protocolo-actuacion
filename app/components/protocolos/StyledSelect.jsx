// Desplegable nativo de la sección Protocolos (condiciones y tipo de arma).
// `describedBy` (opcional): ids de ayuda o aviso del campo.
export default function StyledSelect({ id, value, onChange, children, disabled = false, describedBy }) {
  return (
    <div className="relative mt-2">
      <select
        id={id}
        aria-describedby={describedBy}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="h-12 w-full appearance-none rounded-lg border-[1.5px] border-ds-n-300 bg-white px-3 pr-10 text-base font-medium text-ds-n-900 outline-none transition focus-visible:border-ds-blue-600 focus-visible:shadow-ds-focus disabled:cursor-not-allowed disabled:bg-ds-navy-100"
      >
        {children}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ds-navy-900">
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.51a.75.75 0 01-1.08 0l-4.25-4.51a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </span>
    </div>
  );
}
