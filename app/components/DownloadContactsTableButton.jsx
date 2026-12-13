"use client";

import { useRef, useEffect } from "react";
import { FileDown } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { CONTACTS_TABLE_COLUMNS, CONTACTS_TABLE_FOOTER, getContactTableRows, getContactsTableSubtitle } from "../lib/contactsTable";

// Estilo de impresión: fondo blanco, texto negro y bordes grises (legible en escala de grises)
const PDF_MARGIN_X = 40;
const PDF_LOGO_HEIGHT = 24;
const PDF_BLACK = [17, 17, 17];
const PDF_GRAY_TEXT = [90, 90, 90];
const PDF_GRAY_LINE = [200, 200, 200];
const PDF_GRAY_HEAD = [229, 229, 229];

export default function DownloadContactsTableButton({
  contacts = [],
  title = "Contactos",
  filename = "contactos.pdf",
  variant = "default",
  className = "",
  disabled = false,
}) {
  const logoDataRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      // El logo original es muy grande: se reduce para no inflar el PDF
      const scale = Math.min(1, 900 / img.naturalWidth);
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      logoDataRef.current = { data: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height };
    };
    img.src = "/logo-dge-mendoza.png";
  }, []);

  const handleDownload = () => {
    if (!contacts.length) return;

    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const right = pageWidth - PDF_MARGIN_X;
    const rows = getContactTableRows(contacts);
    const logo = logoDataRef.current;

    doc.setProperties({ title });

    // Encabezado DAE (logo + línea), solo en la primera hoja
    if (logo?.data) {
      try {
        const width = logo.width && logo.height ? (PDF_LOGO_HEIGHT * logo.width) / logo.height : PDF_LOGO_HEIGHT * 5;
        doc.addImage(logo.data, "PNG", PDF_MARGIN_X, 22, width, PDF_LOGO_HEIGHT);
      } catch {}
    }
    doc.setDrawColor(...PDF_GRAY_LINE);
    doc.setLineWidth(0.5);
    doc.line(PDF_MARGIN_X, 56, right, 56);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...PDF_BLACK);
    doc.text(title, PDF_MARGIN_X, 82);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...PDF_GRAY_TEXT);
    doc.text(getContactsTableSubtitle(rows.length), PDF_MARGIN_X, 98);

    const contentWidth = pageWidth - PDF_MARGIN_X * 2;
    autoTable(doc, {
      startY: 112,
      head: [CONTACTS_TABLE_COLUMNS.map((column) => column.toUpperCase())],
      body: rows.map((row) => [row.name, row.phone, row.emailOrLink, row.address]),
      theme: "plain",
      // La fila de títulos se repite en cada hoja y ninguna fila se corta entre hojas
      showHead: "everyPage",
      rowPageBreak: "avoid",
      margin: { top: 40, right: PDF_MARGIN_X, bottom: 48, left: PDF_MARGIN_X },
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: { top: 6, right: 6, bottom: 6, left: 6 },
        overflow: "linebreak",
        valign: "top",
        textColor: PDF_BLACK,
        lineColor: PDF_GRAY_LINE,
        lineWidth: { bottom: 0.5 },
      },
      headStyles: {
        fillColor: PDF_GRAY_HEAD,
        textColor: PDF_BLACK,
        fontStyle: "bold",
        fontSize: 7.5,
        lineWidth: 0,
      },
      columnStyles: {
        0: { cellWidth: contentWidth * 0.3, fontStyle: "bold" },
        1: { cellWidth: contentWidth * 0.17 },
        2: { cellWidth: contentWidth * 0.3 },
        3: { cellWidth: contentWidth * 0.23 },
      },
    });

    // Pie en todas las hojas
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      doc.setPage(page);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...PDF_GRAY_TEXT);
      doc.text(CONTACTS_TABLE_FOOTER, PDF_MARGIN_X, pageHeight - 22);
      doc.text(`Página ${page} de ${pages}`, right, pageHeight - 22, { align: "right" });
    }

    doc.save(filename);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleDownload}
        disabled={disabled || !contacts.length}
        aria-label="Descargar PDF"
        title="Descargar PDF"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
      >
        <FileDown size={20} strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={disabled || !contacts.length}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-4 text-[15px] font-bold leading-5 text-ds-navy-900 transition-colors hover:bg-ds-navy-100 focus-visible:relative focus-visible:z-10 focus-visible:shadow-ds-focus focus-visible:outline-none active:bg-ds-n-200 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${className}`}
    >
      <FileDown size={20} strokeWidth={2} aria-hidden="true" />
      Descargar PDF
    </button>
  );
}
