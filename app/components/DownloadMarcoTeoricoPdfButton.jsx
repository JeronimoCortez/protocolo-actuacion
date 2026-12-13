"use client";

import { useRef, useEffect } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Download } from "lucide-react";

const PAGE_MARGIN = 44;
const TOP_OFFSET = 20;

function normalizeInlineMarkdown(text) {
  return String(text || "")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export default function DownloadMarcoTeoricoPdfButton({
  blocks = [],
  title = "Marco Teórico General",
  filename = "marco-teorico-general.pdf",
  // "icon": botón cuadrado de 44px (barra compacta en mobile)
  variant = "default",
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
      logoDataRef.current = canvas.toDataURL("image/png");
    };
    img.src = "/logo-dge-mendoza.png";
  }, []);

  const handleDownload = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - PAGE_MARGIN * 2;

    const logoData = logoDataRef.current;

    let y = PAGE_MARGIN + TOP_OFFSET;

    function drawPageHeader() {
      if (logoData) {
        try {
          doc.addImage(logoData, "PNG", PAGE_MARGIN, 12, 114, 28);
        } catch {}
      }
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(PAGE_MARGIN, 42, pageWidth - PAGE_MARGIN, 42);
    }

    function drawPageFooter() {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("PROTOCOLO DE ACTUACION - DAE", pageWidth / 2, pageHeight - 18, { align: "center" });
      doc.setTextColor(0, 0, 0);
    }

    drawPageHeader();
    drawPageFooter();

    function ensureSpace(minHeight = 24) {
      if (y + minHeight > pageHeight - PAGE_MARGIN) {
        doc.addPage();
        drawPageHeader();
        drawPageFooter();
        y = PAGE_MARGIN + TOP_OFFSET;
      }
    }

    function drawTextBlock(text, options = {}) {
      const {
        fontSize = 11,
        fontStyle = "normal",
        lineHeight = 1.5,
        spaceAfter = 10,
        indent = 0,
      } = options;

      const clean = normalizeInlineMarkdown(text);
      if (!clean) {
        y += spaceAfter;
        return;
      }

      doc.setFont("helvetica", fontStyle);
      doc.setFontSize(fontSize);

      const maxWidth = Math.max(80, contentWidth - indent);
      const lines = doc.splitTextToSize(clean, maxWidth);
      const lineHeightPt = fontSize * lineHeight;

      for (const line of lines) {
        ensureSpace(lineHeightPt + 4);
        doc.setFont("helvetica", fontStyle);
        doc.setFontSize(fontSize);
        doc.setTextColor(30, 41, 59);
        doc.text(line, PAGE_MARGIN + indent, y);
        y += lineHeightPt;
      }

      y += spaceAfter;
    }

    drawTextBlock(title, { fontSize: 18, fontStyle: "bold", lineHeight: 1.2, spaceAfter: 20 });

    for (const block of blocks) {
      if (block.type === "heading") {
        const level = Number(block.level || 3);
        if (level <= 1) {
          drawTextBlock(block.text, { fontSize: 16, fontStyle: "bold", lineHeight: 1.25, spaceAfter: 12 });
        } else if (level === 2) {
          drawTextBlock(block.text, { fontSize: 13, fontStyle: "bold", lineHeight: 1.3, spaceAfter: 10 });
        } else {
          drawTextBlock(block.text, { fontSize: 11, fontStyle: "bold", lineHeight: 1.35, spaceAfter: 8 });
        }
        continue;
      }

      if (block.type === "paragraph") {
        drawTextBlock(block.text, { fontSize: 11, lineHeight: 1.5, spaceAfter: 10 });
        continue;
      }

      if (block.type === "list") {
        for (const item of block.items || []) {
          drawTextBlock(`- ${item}`, { fontSize: 11, lineHeight: 1.45, spaceAfter: 6, indent: 10 });
        }
        y += 4;
        continue;
      }

      if (block.type === "table") {
        const headers = (block.headers || []).map((cell) => normalizeInlineMarkdown(cell));
        const rows = (block.rows || []).map((row) =>
          row.map((cell) => normalizeInlineMarkdown(cell))
        );

        ensureSpace(80);
        autoTable(doc, {
          startY: y,
          head: [headers],
          body: rows,
          theme: "grid",
          margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
          styles: {
            font: "helvetica",
            fontSize: 9,
            cellPadding: 4,
            overflow: "linebreak",
            textColor: [30, 41, 59],
            valign: "top",
          },
          headStyles: {
            fillColor: [241, 245, 249],
            textColor: [15, 23, 42],
            fontStyle: "bold",
          },
          bodyStyles: {
            fillColor: [255, 255, 255],
          },
        });

        y = (doc.lastAutoTable?.finalY ?? y) + 14;
      }
    }

    doc.save(filename);
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleDownload}
        aria-label="Descargar Marco Teórico"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] border-ds-n-300 bg-white text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
      >
        <Download size={20} strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-4 text-[15px] font-bold text-white transition-colors hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none sm:w-auto"
    >
      <Download size={20} strokeWidth={2} aria-hidden="true" />
      Descargar Marco Teórico
    </button>
  );
}


