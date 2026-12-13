"use client";

import { Printer } from "lucide-react";

const PRINT_FOOTER = "Marco Teórico · Protocolo de Actuación";

const escapeCss = (value) => String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const escapeHtml = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export default function PrintSectionButton({
  sectionId,
  title,
  label,
  // "icon": botón cuadrado de 44px (barra compacta en mobile)
  variant = "default",
}) {
  const handlePrint = () => {
    const section = document.getElementById(sectionId);
    if (!section) return;

    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) return;

    const html = `
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>${escapeHtml(title)}</title>
          <style>
            @page {
              size: A4;
              margin: 18mm 16mm 20mm;
              @top-left { content: "${escapeCss(title)}"; font: 9pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #444; }
              @bottom-left { content: "${PRINT_FOOTER}"; font: 9pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #444; }
              @bottom-right { content: counter(page); font: 9pt "Helvetica Neue", Helvetica, Arial, sans-serif; color: #444; }
            }
            :root { color-scheme: light; }
            body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; margin: 0; padding: 0; color: #000; background: #fff; }
            h1, h2, h3, h4 { color: #000; letter-spacing: -0.01em; margin-top: 1.1em; margin-bottom: 0.5em; break-after: avoid; page-break-after: avoid; break-inside: avoid; }
            .print-title { font-size: 24px; margin: 0 0 16px; }
            p, li, td, th { font-size: 14px; line-height: 1.65; orphans: 3; widows: 3; }
            ul { padding-left: 22px; }
            table { border-collapse: collapse; width: 100%; margin: 12px 0; }
            thead { display: table-header-group; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            th, td { border: 1px solid #9ca3af; text-align: left; padding: 6px 8px; vertical-align: top; }
            th { background: #e5e7eb; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            td:first-child { font-weight: 600; }
            a { color: #000; text-decoration: underline; }
            a[href^="http"]::after { content: " (" attr(href) ")"; font-size: 0.85em; word-break: break-all; }
            mark { background: none; color: inherit; outline: none; }
            .sr-only { display: none; }
            .print-header { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
            .print-header-logo { width: 140px; height: auto; }
.print-header-sep { border: none; border-top: 1px solid #e2e8f0; margin: 0 0 12px; }
            [data-print-hide] { display: none !important; }
          </style>
        </head>
        <body>
          <div class="print-header">
            <img src="/logo-dge-mendoza.png" alt="Logo DGE Mendoza" class="print-header-logo" />
          </div>
          <hr class="print-header-sep" />
          <h1 class="print-title">${escapeHtml(title)}</h1>
          ${section.innerHTML}
        <script>
          window.addEventListener("load", () => {
            setTimeout(() => {
              window.focus();
              window.print();
            }, 200);
          });
          window.addEventListener("afterprint", () => window.close());
        </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handlePrint}
        aria-label={label}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
      >
        <Printer size={20} strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-[15px] font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none sm:w-auto"
    >
      <Printer size={20} strokeWidth={2} aria-hidden="true" />
      {label}
    </button>
  );
}
