import { DAE_OPEN_LABEL } from "../lib/daeSchedule";

// Estado de DAE con texto (no solo color): "Abierto ahora" / "Cerrado · abre 8:00".
export function daeStatusText(isOpen) {
  return isOpen ? "Abierto ahora" : `Cerrado · abre ${DAE_OPEN_LABEL}`;
}

export default function DaeStatusPill({ isOpen }) {
  return (
    <span
      className={`inline-flex h-7 items-center gap-2 rounded px-2 text-sm font-semibold leading-5 ${
        isOpen ? "bg-ds-green-100 text-ds-green-700" : "bg-ds-amber-100 text-ds-amber-800"
      }`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${isOpen ? "bg-ds-green-600" : "bg-ds-amber-400"}`} aria-hidden="true" />
      {daeStatusText(isOpen)}
    </span>
  );
}
