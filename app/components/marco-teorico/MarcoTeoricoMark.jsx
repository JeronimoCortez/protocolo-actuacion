import { SectionIcon } from "../brandIcons";

// Icono oficial del Marco Teórico (círculo naranja con asterisco). Por defecto 40px mobile / 56px desktop;
// `small` para la barra compacta y `className` para otros tamaños.
export function MarcoTeoricoMark({ small = false, className }) {
  return (
    <SectionIcon
      type="bibliografia"
      className={className ?? (small ? "h-8 w-8" : "h-10 w-10 md:h-14 md:w-14")}
    />
  );
}
