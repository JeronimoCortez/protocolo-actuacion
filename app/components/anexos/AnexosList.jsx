"use client";

import { useEffect, useRef, useState } from "react";
import ActaFormModal from "./ActaFormModal";
import AnexoCard from "./AnexoCard";
import PdfViewerModal from "./PdfViewerModal";

export default function AnexosList({ anexos }) {
  const [openAnexo, setOpenAnexo] = useState(null);
  // Anexo con formulario online abierto; el formulario se desmonta al cerrar, así no queda ningún dato en memoria
  const [openForm, setOpenForm] = useState(null);
  // Botón que abrió el visor o el formulario: recibe el foco al cerrar (Safari no enfoca botones al hacer clic)
  const triggerRef = useRef(null);

  useEffect(() => {
    if (openAnexo || openForm) return;
    triggerRef.current?.focus();
    triggerRef.current = null;
  }, [openAnexo, openForm]);

  return (
    <>
      <ul className="grid list-none grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-[25px]">
        {anexos.map((anexo) => (
          <li key={anexo.id}>
            <AnexoCard
              anexo={anexo}
              onView={(selected, trigger) => {
                triggerRef.current = trigger;
                setOpenAnexo(selected);
              }}
              onFillForm={(selected, trigger) => {
                triggerRef.current = trigger;
                setOpenForm(selected);
              }}
            />
          </li>
        ))}
      </ul>
      <PdfViewerModal anexo={openAnexo} onClose={() => setOpenAnexo(null)} />
      {openForm?.formulario === "acta" ? <ActaFormModal anexo={openForm} open onClose={() => setOpenForm(null)} /> : null}
    </>
  );
}
