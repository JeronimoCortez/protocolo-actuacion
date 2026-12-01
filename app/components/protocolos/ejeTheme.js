// Colores por eje (identidad del rediseño). `color` = banda/relleno, `on` = texto sobre la banda
// (blanco o navy según contraste), `label` = variante oscurecida para texto sobre fondo claro.
const NAVY = "#212651";
const WHITE = "#ffffff";

const EJE_THEME = {
  1: { color: "#bc484a", on: WHITE, label: "#ba484a" },
  2: { color: "#a5c95a", on: NAVY, label: "#607455" },
  3: { color: "#6b984e", on: WHITE, label: "#55764f" },
  4: { color: "#212651", on: WHITE, label: "#212651" },
  5: { color: "#1278b8", on: WHITE, label: "#1373b2" },
  6: { color: "#14b4d7", on: NAVY, label: "#1a769c" },
  7: { color: "#97d4e5", on: NAVY, label: "#536f8f" },
  8: { color: "#386742", on: WHITE, label: "#386742" },
  9: { color: "#524596", on: WHITE, label: "#524596" },
  10: { color: "#6767ad", on: WHITE, label: "#6767ad" },
  11: { color: "#b3add6", on: NAVY, label: "#6a6a94" },
};

const FALLBACK = { color: NAVY, on: WHITE, label: NAVY };

export function getEjeTheme(numero) {
  return EJE_THEME[Number.parseInt(String(numero ?? ""), 10)] ?? FALLBACK;
}
