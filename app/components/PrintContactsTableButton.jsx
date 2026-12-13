"use client";

import { Printer } from "lucide-react";
import { CONTACTS_TABLE_COLUMNS, CONTACTS_TABLE_FOOTER, getContactTableRows, getContactsTableSubtitle } from "../lib/contactsTable";

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Mismo diseño que el PDF: A4 horizontal, fondo blanco, texto negro y bordes grises.
// La fila de títulos se repite en cada hoja (thead) y las filas no se cortan entre hojas.
function buildPrintHtml(contacts, title) {
  const rows = getContactTableRows(contacts);
  const escapedTitle = escapeHtml(title);
  const footer = escapeHtml(CONTACTS_TABLE_FOOTER);
  const logoUrl = `${window.location.origin}/logo-dge-mendoza.png`;

  const tableRows = rows
    .map(
      (row) => `<tr>
        <td class="col-name">${escapeHtml(row.name)}</td>
        <td>${escapeHtml(row.phone)}</td>
        <td class="col-link">${escapeHtml(row.emailOrLink)}</td>
        <td>${escapeHtml(row.address)}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapedTitle}</title>
    <style>
      @page {
        size: A4 landscape;
        margin: 12mm 14mm 16mm;
        @bottom-left { content: "${footer}"; font: 7.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #5a5a5a; }
        @bottom-right { content: "Página " counter(page) " de " counter(pages); font: 7.5pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #5a5a5a; }
      }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        background: #fff;
        color: #111;
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .top img { display: block; height: 24pt; width: auto; }
      .top { padding-bottom: 8pt; border-bottom: 0.5pt solid #c8c8c8; margin-bottom: 14pt; }
      h1 { margin: 0; font-size: 16pt; line-height: 20pt; font-weight: 700; color: #111; }
      .meta { margin: 3pt 0 12pt; font-size: 9pt; color: #5a5a5a; }
      table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8.5pt; line-height: 1.35; }
      thead { display: table-header-group; }
      th {
        background: #e5e5e5;
        color: #111;
        font-size: 7.5pt;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-align: left;
        text-transform: uppercase;
        padding: 6pt;
      }
      td { padding: 6pt; border-bottom: 0.5pt solid #c8c8c8; vertical-align: top; overflow-wrap: anywhere; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      .col-name { font-weight: 700; }
      col.name, col.link { width: 30%; }
      col.phone { width: 17%; }
      col.address { width: 23%; }
      @media screen { body { max-width: 297mm; margin: 0 auto; padding: 12mm 14mm; } }
    </style>
  </head>
  <body>
    <div class="top"><img id="logo" src="${escapeHtml(logoUrl)}" alt="DGE · Dirección de Acompañamiento Escolar" /></div>
    <h1>${escapedTitle}</h1>
    <p class="meta">${escapeHtml(getContactsTableSubtitle(rows.length))}</p>
    <table>
      <colgroup><col class="name" /><col class="phone" /><col class="link" /><col class="address" /></colgroup>
      <thead>
        <tr>${CONTACTS_TABLE_COLUMNS.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join("")}</tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>
    <script>
      (function () {
        var printed = false;
        function go() {
          if (printed) return;
          printed = true;
          setTimeout(function () { window.focus(); window.print(); }, 150);
        }
        var logo = document.getElementById("logo");
        if (!logo || logo.complete) go();
        else { logo.addEventListener("load", go); logo.addEventListener("error", go); }
        window.addEventListener("afterprint", function () { window.close(); });
      })();
    </script>
  </body>
</html>`;
}

export default function PrintContactsTableButton({
  contacts = [],
  title = "Contactos",
  label = "Imprimir tabla",
  variant = "default",
  className = "",
  disabled = false,
}) {
  const handlePrint = () => {
    if (!contacts.length) return;

    const printWindow = window.open("", "_blank", "width=1100,height=700");
    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(buildPrintHtml(contacts, title));
    printWindow.document.close();
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handlePrint}
        disabled={disabled || !contacts.length}
        aria-label={label}
        title={label}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
      >
        <Printer size={20} strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      disabled={disabled || !contacts.length}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-[15px] font-bold leading-5 text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:relative focus-visible:z-10 focus-visible:shadow-ds-focus focus-visible:outline-none active:bg-ds-n-200 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${className}`}
    >
      <Printer size={20} strokeWidth={2} aria-hidden="true" />
      {label}
    </button>
  );
}
