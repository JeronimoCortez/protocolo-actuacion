// Anexos del Protocolo, en el orden del documento. Los PDF originales están en app/data/anexos (se sirven por
// /api/descargas) y las portadas y banners en public.
// `formulario`: formulario online del anexo; si existe, "Descargar" de la tarjeta lo abre en un modal.
// `accent`: color de la franja de 11 segmentos del header (globals.css).
export const anexos = [
  {
    id: "anexo-1",
    numero: "I",
    titulo: "Formulario de Acta – Ley N.° 9054",
    descripcion:
      "Acta para informar a la Asesoría de Niños, Niñas y Adolescentes la posible comisión de un delito de violencia o abuso sexual contra un estudiante.",
    paginas: 2,
    peso: "150 KB",
    accent: "var(--ds-stripe-1)",
    href: "/api/descargas?ref=anexos/Anexo_1.pdf&format=pdf&filename=Anexo_1",
    archivo: "Anexo_1.pdf",
    formulario: "acta",
    portada: "/portada-anexo-1.png",
    banner: "/banner-anexo-1.png",
    bannerMobile: "/banner-anexo-1-mobile.png",
  },
  {
    id: "anexo-2",
    numero: "II",
    titulo: "Enfoques teóricos que orientan la intervención",
    descripcion:
      "Marco normativo, principios rectores y fundamentos conceptuales de los 11 ejes, con señales de alerta y acciones preventivas.",
    paginas: 35,
    peso: "942 KB",
    accent: "var(--ds-stripe-5)",
    href: "/api/descargas?ref=anexos/Anexo_2.pdf&format=pdf&filename=Anexo_2",
    archivo: "Anexo_2.pdf",
    portada: "/portada-anexo-2.png",
    banner: "/banner-anexo-2.png",
    bannerMobile: "/banner-anexo-2-mobile.png",
  },
  {
    id: "anexo-3",
    numero: "III",
    titulo: "Protocolo de Actuación",
    descripcion:
      "Pasos de actuación para cada emergente de los 11 ejes: a quién avisar, cómo intervenir y cómo registrar en el GEI.",
    paginas: 40,
    peso: "1,2 MB",
    accent: "var(--ds-stripe-3)",
    href: "/api/descargas?ref=anexos/Anexo_3.pdf&format=pdf&filename=Anexo_3",
    archivo: "Anexo_3.pdf",
    portada: "/portada-anexo-3.png",
    banner: "/banner-anexo-3.png",
    bannerMobile: "/banner-anexo-3-mobile.png",
  },
  {
    id: "anexo-4",
    numero: "IV",
    titulo: "Datos de interés por departamento",
    descripcion:
      "Directorio de contactos y recursos de la provincia: emergencias, género, salud mental, adicciones y organismos de protección, organizado por departamento.",
    paginas: 27,
    peso: "2,1 MB",
    accent: "var(--ds-stripe-9)",
    href: "/api/descargas?ref=anexos/Anexo_4.pdf&format=pdf&filename=Anexo_4",
    archivo: "Anexo_4.pdf",
    portada: "/portada-anexo-4.png",
    banner: "/banner-anexo-4.png",
    bannerMobile: "/banner-anexo-4-mobile.png",
  },
];
