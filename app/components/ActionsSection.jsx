import ActionCard from "./ActionCard";
import ContactsCard from "./ContactsCard";
import DaeCentralCard from "./DaeCentralCard";

export default function ActionsSection({ actionCards, contacts }) {
  // Sube sobre la banda azul del hero: 30px por debajo de xl y 88px desde xl
  return (
    <section
      className="relative z-10 mx-auto -mt-[30px] w-full max-w-[1440px] px-4 pb-12 md:px-10 xl:-mt-[88px] xl:px-20"
      aria-label="Acciones principales"
    >
      <div className="grid grid-cols-1 items-start gap-7 md:gap-10 lg:hidden">
        <div className="flex flex-col gap-3 md:gap-5">
          {actionCards.map((card) => (
            <ActionCard key={card.id} card={card} />
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <DaeCentralCard />
          <ContactsCard contacts={contacts} />
        </div>
      </div>

      <div className="hidden gap-6 lg:flex lg:flex-col">
        {/* items-stretch: las dos columnas tienen el mismo alto. Los accesos (flex-1) se reparten la altura cuando
            DAE Central es más alta (fuera de horario); si es más baja, la tarjeta se estira hasta el último acceso. */}
        <div className="grid items-stretch gap-10 lg:grid-cols-[minmax(0,1fr)_520px]">
          <div className="flex h-full flex-col gap-5">
            {actionCards.map((card) => (
              <ActionCard key={`desktop-${card.id}`} card={card} className="lg:flex-1" />
            ))}
          </div>

          <DaeCentralCard />
        </div>

        <ContactsCard contacts={contacts} />
      </div>
    </section>
  );
}
