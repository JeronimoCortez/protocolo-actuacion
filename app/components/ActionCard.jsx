import { ArrowRightIcon } from "./icons";

// "Actuar" (red) va en rojo claro; "Comprender" (yellow) y "Recursos" (green) comparten la variante navy.
// --accent es el color del borde en hover y --accent-strong el de la flecha.
const VARIANTS = {
  red: {
    container: "border-ds-red-100 bg-ds-red-50",
    divider: "bg-ds-red-100",
    letter: "text-ds-red-600",
    label: "text-ds-red-700",
    accent: { "--accent": "var(--ds-red-600)", "--accent-strong": "var(--ds-red-700)" },
  },
  navy: {
    container: "border-ds-n-200 bg-ds-navy-100",
    divider: "bg-ds-n-200",
    letter: "text-ds-navy-900",
    label: "text-ds-navy-900",
    accent: { "--accent": "var(--ds-navy-900)", "--accent-strong": "var(--ds-navy-900)" },
  },
};

export default function ActionCard({ card, className = "" }) {
  const styles = card.color === "red" ? VARIANTS.red : VARIANTS.navy;
  const letter = card.icon || card.title?.charAt(0);

  // Paddings con 1px menos para compensar el borde: divisor a 62/104px y textos a 82/132px del borde de la tarjeta
  return (
    <a
      href={card.link}
      type="button"
      style={styles.accent}
      className={`group flex min-h-[107px] items-center rounded-lg border pl-[7px] pr-[15px] text-left transition-[border-color,box-shadow] duration-150 hover:border-[color:var(--accent)] hover:shadow-ds-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[0.5px] focus-visible:outline-ds-blue-600 md:min-h-[127px] md:pl-[23px] md:pr-[23px] ${styles.container} ${
        card.disabled ? "cursor-not-allowed opacity-90" : "cursor-pointer"
      } ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`w-11 shrink-0 text-center text-[60px] font-bold leading-none md:w-14 md:text-[76px] ${styles.letter}`}
      >
        {letter}
      </span>
      <span
        aria-hidden="true"
        className={`ml-[10px] mr-[19px] h-[68px] w-px shrink-0 md:ml-6 md:mr-[27px] md:h-20 ${styles.divider}`}
      />
      <span className="min-w-0 flex-1">
        <span className={`block text-[13px] font-bold uppercase leading-4 tracking-[1.4px] ${styles.label}`}>
          {card.label}
        </span>
        <span className="mt-1 block text-[22px] font-bold leading-7 text-ds-n-900 md:text-[24px] md:leading-[30px]">
          {card.title}
        </span>
        <span className="block text-base leading-[22px] text-ds-n-600 md:text-[17px] md:leading-6">
          {card.description}
        </span>
      </span>
      <ArrowRightIcon
        aria-hidden="true"
        className="ml-3 h-6 w-6 shrink-0 text-ds-n-600 transition-colors duration-150 group-hover:text-[color:var(--accent-strong)]"
      />
    </a>
  );
}
