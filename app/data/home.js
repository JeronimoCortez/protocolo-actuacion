export const navItems = [
  { label: "Inicio", active: true, link: "/" },
  { label: "Marco Teórico", active: true, link: "/marco-teorico" },
  { label: "Protocolos", active: true, link: "/protocolos" },
  { label: "Recursos y Contactos", active: true, link: "/recursos-contactos" },
  { label: "Acta", active: true, link: "/acta" },
  { label: "Anexos", active: true, link: "/anexos" },
];

export const actionCards = [
  {
    id: "urgent",
    label: "Urgente",
    title: "Actuar",
    description: "Procedimiento ante emergentes",
    color: "red",
    icon: "A",
    link: "/protocolos",
    disabled: false,
  },
  {
    id: "conceptual",
    label: "Conceptual",
    title: "Comprender",
    description: "Marcos conceptuales",
    color: "yellow",
    icon: "C",
    link: "/marco-teorico",
    disabled: false,
  },
  {
    id: "resources",
    label: "Recursos",
    title: "Recursos",
    description: "Contactos y redes",
    color: "green",
    icon: "R",
    link: "/recursos-contactos",
    disabled: false,
  },
];

export const contacts = [
  {
    name: "Policía / Emergencias",
    number: "911",
    icon: "phone",
    iconBg: "bg-[oklch(0.97_0.01_25)]",
    iconStroke: "oklch(0.55 0.22 25)",
    accent: "blue",
  },
  {
    name: "Emergencia Médica",
    number: "911",
    icon: "medical",
    iconBg: "bg-[oklch(0.97_0.01_150)]",
    iconStroke: "oklch(0.45 0.18 150)",
    accent: "red",
  },
  {
    name: "DAE Central",
    number: "4231473",
    icon: "device",
    iconBg: "bg-[oklch(0.95_0.01_250)]",
    iconStroke: "var(--primary)",
    accent: "navy",
  },
];

export const quickAccess = [
  { id: "911", label: "Llamar 911", description: "Policía y emergencias", number: "911", href: "tel:911", accent: "red" },
  { id: "medica", label: "Emergencia Médica", description: "Ambulancia y salud", number: "911", href: "tel:911", accent: "green" },
  { id: "dae", label: "Llamar a DAE", description: "8:00 a 17:00 hs", number: "4231473", href: "tel:4231473", accent: "blue" },
  { id: "recursos", label: "Ver Recursos", description: "Agenda de contactos", href: "/recursos-contactos", accent: "slate" },
];
