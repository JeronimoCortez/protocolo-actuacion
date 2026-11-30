import Link from "next/link";

// Franja con los colores de las 11 secciones (variables --ds-stripe-N en globals.css).
// La altura la define quien la usa: h-9 xl:h-10 en el header, h-1.5 en el footer.
const STRIPE_COLORS = Array.from({ length: 11 }, (_, index) => `var(--ds-stripe-${index + 1})`);

// Con `ejes`, cada segmento es un enlace a /protocolos con ese eje seleccionado.
export default function TabStripe({ ejes, onNavigate, className = "" }) {
  if (!ejes?.length) {
    return (
      <div className={`flex ${className}`.trim()} aria-hidden="true">
        {STRIPE_COLORS.map((color) => (
          <div key={color} className="flex-1" style={{ backgroundColor: color }} />
        ))}
      </div>
    );
  }

  return (
    <nav aria-label="Ejes del protocolo" className={`flex ${className}`.trim()}>
      {ejes.map(({ numero, nombre }) => (
        <Link
          key={numero}
          href={`/protocolos?eje=${numero}`}
          onClick={onNavigate}
          aria-label={`Eje ${numero}: ${nombre}`}
          title={`Eje ${numero} · ${nombre}`}
          className="eje-tab group flex flex-1 items-center justify-center transition-[filter] duration-150 hover:brightness-105 active:brightness-95"
          style={{ backgroundColor: `var(--ds-eje-${numero})` }}
        >
          <img
            src={`/icons/ejes/eje-${numero.padStart(2, "0")}.png`}
            alt=""
            width={28}
            height={28}
            draggable={false}
            decoding="async"
            className="h-6 w-6 motion-safe:transition-transform motion-safe:duration-150 motion-safe:group-hover:scale-110 xl:h-7 xl:w-7"
          />
        </Link>
      ))}
    </nav>
  );
}
