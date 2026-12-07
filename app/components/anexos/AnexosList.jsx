"use client";

import { useEffect, useRef, useState } from "react";
import AnexoCard from "./AnexoCard";
import PdfViewerModal from "./PdfViewerModal";

export default function AnexosList({ anexos }) {
  const [openAnexo, setOpenAnexo] = useState(null);
  // Botón "Visualizar" que abrió el visor: recibe el foco al cerrar (Safari no enfoca botones al hacer clic)
  const triggerRef = useRef(null);

  useEffect(() => {
    if (openAnexo) return;
    triggerRef.current?.focus();
    triggerRef.current = null;
  }, [openAnexo]);

  return (
    <>
      <ul className="grid list-none grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-[25px]">
        {anexos.map((anexo) => (
          <li key={anexo.id}>
            <AnexoCard
              anexo={anexo}
              onView={(selected, trigger) => {
                triggerRef.current = trigger;
                setOpenAnexo(selected);
              }}
            />
          </li>
        ))}
      </ul>
      <PdfViewerModal anexo={openAnexo} onClose={() => setOpenAnexo(null)} />
    </>
  );
}
