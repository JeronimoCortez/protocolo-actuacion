import { CONTACTS_TABLE_COLUMNS, CONTACTS_TABLE_FOOTER, getContactTableRows, getContactsTableSubtitle } from "../../lib/contactsTable";

// Versión impresa de la página (Ctrl+P): oculta en pantalla; al imprimir reemplaza a tarjetas, filtros y botones
// por la misma tabla que "Imprimir tabla" / "Descargar PDF", con todos los contactos del filtro actual.
const PAGE_RULES = `
@media print {
  @page {
    size: A4 landscape;
    margin: 12mm 14mm 16mm;
    @bottom-left { content: "${CONTACTS_TABLE_FOOTER}"; font: 7.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #5a5a5a; }
    @bottom-right { content: "Página " counter(page) " de " counter(pages); font: 7.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #5a5a5a; }
  }
}`;

export default function ContactsPrintTable({ contacts, title }) {
  const rows = getContactTableRows(contacts);

  return (
    <div data-contacts-print className="hidden bg-white font-sans text-[#111] print:block">
      <style>{PAGE_RULES}</style>
      <div className="mb-[14pt] border-b-[0.5pt] border-[#c8c8c8] pb-[8pt]">
        <img src="/logo-dge-mendoza.png" alt="DGE · Dirección de Acompañamiento Escolar" className="block h-[24pt] w-auto" />
      </div>
      <p className="text-[16pt] font-bold leading-[20pt]">{title}</p>
      <p className="mb-[12pt] mt-[3pt] text-[9pt] text-[#5a5a5a]">{getContactsTableSubtitle(rows.length)}</p>
      {rows.length ? (
        <table className="w-full table-fixed border-collapse text-[8.5pt] leading-[1.35]">
          <colgroup>
            <col className="w-[30%]" />
            <col className="w-[17%]" />
            <col className="w-[30%]" />
            <col className="w-[23%]" />
          </colgroup>
          {/* thead se repite en cada hoja; las filas no se cortan entre hojas */}
          <thead className="[display:table-header-group]">
            <tr>
              {CONTACTS_TABLE_COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="bg-[#e5e5e5] p-[6pt] text-left text-[7.5pt] font-bold uppercase tracking-[0.04em] [print-color-adjust:exact]"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${contacts[index].id}`} className="break-inside-avoid">
                <td className="border-b-[0.5pt] border-[#c8c8c8] p-[6pt] align-top font-bold [overflow-wrap:anywhere]">{row.name}</td>
                <td className="border-b-[0.5pt] border-[#c8c8c8] p-[6pt] align-top [overflow-wrap:anywhere]">{row.phone}</td>
                <td className="border-b-[0.5pt] border-[#c8c8c8] p-[6pt] align-top [overflow-wrap:anywhere]">{row.emailOrLink}</td>
                <td className="border-b-[0.5pt] border-[#c8c8c8] p-[6pt] align-top [overflow-wrap:anywhere]">{row.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-[10pt]">No hay contactos para imprimir con el filtro actual.</p>
      )}
    </div>
  );
}
