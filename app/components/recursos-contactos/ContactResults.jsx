import ContactCard from "../contactos/ContactCard";

const GRID = "grid gap-3 md:grid-cols-2 md:gap-6";

// Recorta la vista (destacados + grupos, o lista plana) a los primeros `limit` contactos.
export function sliceResultsView(view, limit) {
  let remaining = limit;
  const take = (contacts) => {
    const slice = contacts.slice(0, Math.max(0, remaining));
    remaining -= slice.length;
    return slice;
  };
  const featured = take(view.featured);
  const groups = view.groups
    .map((group) => ({ ...group, visible: take(group.contacts) }))
    .filter((group) => group.visible.length);
  return { ...view, featured, groups };
}

function GroupHeading({ group, id }) {
  const total = group.contacts.length;
  return (
    <h3
      id={id}
      className={`flex items-baseline gap-2.5 border-b border-ds-n-200 pb-2 font-bold text-ds-navy-900 ${
        group.kind === "letter" ? "text-2xl leading-8" : "text-xl leading-7 md:text-[22px]"
      }`}
    >
      <span className="min-w-0">{group.title}</span>
      <span className="shrink-0 text-sm font-semibold leading-5 text-ds-n-600">
        <span className="sr-only">(</span>
        {total}
        <span className="sr-only"> {total === 1 ? "contacto" : "contactos"})</span>
      </span>
    </h3>
  );
}

// view: { featured: [], groups: [{ id, kind: "letter" | "category" | "flat", title, contacts, visible }] }
export default function ContactResults({ view, openContactId, onToggle, showCategory }) {
  const renderCard = (contact, headingLevel) => (
    <ContactCard
      key={contact.id}
      contact={contact}
      isOpen={openContactId === contact.id}
      onToggle={() => onToggle(contact.id)}
      showCategory={showCategory}
      headingLevel={headingLevel}
    />
  );

  return (
    <div className="space-y-8">
      {view.featured.length ? <div className={GRID}>{view.featured.map((contact) => renderCard(contact, 3))}</div> : null}

      {view.groups.map((group) =>
        group.kind === "flat" ? (
          <div key={group.id} className={GRID}>
            {group.visible.map((contact) => renderCard(contact, 3))}
          </div>
        ) : (
          <section key={group.id} aria-labelledby={`${group.id}-titulo`} className="space-y-4">
            <GroupHeading group={group} id={`${group.id}-titulo`} />
            <div className={GRID}>{group.visible.map((contact) => renderCard(contact, 4))}</div>
          </section>
        )
      )}
    </div>
  );
}
