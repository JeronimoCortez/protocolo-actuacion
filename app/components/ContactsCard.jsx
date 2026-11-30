import { PhoneIcon } from "./icons";

// Color de acento de cada contacto (campo accent en data/home.js)
const ACCENT_COLORS = {
  blue: "var(--ds-blue-600)",
  red: "var(--ds-red-600)",
  navy: "var(--ds-navy-900)",
};

export default function ContactsCard({ contacts }) {
  return (
    <section className="mt-10" aria-labelledby="contacts-heading">
      <h2 id="contacts-heading" className="mb-5 text-[22px] font-bold leading-7 tracking-normal text-ds-navy-900 md:text-[24px] md:leading-[30px]">
        Contactos de Emergencia
      </h2>

      {/* 3 columnas solo desde xl: por debajo la etiqueta y el botón Llamar no entran en una fila */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3 xl:gap-10">
        {contacts.map((contact) => (
          <a
            key={contact.name}
            href={`tel:${contact.number}`}
            aria-label={`Llamar a ${contact.name} al ${contact.number}`}
            style={{ "--accent": ACCENT_COLORS[contact.accent] ?? ACCENT_COLORS.navy }}
            className="relative flex flex-col overflow-hidden rounded-lg border border-ds-n-200 bg-white py-4 pl-7 pr-4 shadow-ds-card-sm transition-[border-color,box-shadow] duration-150 hover:border-[color:var(--accent)] hover:shadow-ds-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[0.5px] focus-visible:outline-ds-blue-600 md:min-h-24 md:flex-row md:items-center md:justify-between md:gap-4"
          >
            <span className="absolute inset-y-0 left-0 w-1 bg-[color:var(--accent)]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[13px] font-bold uppercase leading-4 tracking-[1.4px] text-[color:var(--accent)]">
                {contact.name}
              </span>
              <span className="mt-1 block text-[32px] font-bold leading-none text-ds-n-900">{contact.number}</span>
            </span>
            <span className="mt-3 flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-[color:var(--accent)] text-base font-semibold text-white md:mt-0 md:w-[92px]">
              <PhoneIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
              Llamar
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
