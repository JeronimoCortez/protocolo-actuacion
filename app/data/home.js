export const navItems = [
  { label: "Inicio", active: true, link: "/" },
  { label: "Protocolos", active: true, link: "/protocolos" },
  { label: "Marco Teórico", active: true, link: "/marco-teorico" },
  { label: "Recursos y Contactos", active: true, link: "/recursos-contactos" },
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
  {
    label: "Llamar 911",
    href: "tel:911",
    colorClass: "bg-[oklch(0.25_0.08_15)] text-[oklch(0.75_0.2_20)]",
    iconBgClass: "bg-[oklch(0.55_0.22_25)]",
    icon: "alert",
  },
  {
    label: "Emergencia Médica",
    href: "tel:911",
    colorClass: "bg-[oklch(0.18_0.06_150)] text-[oklch(0.7_0.18_150)]",
    iconBgClass: "bg-[oklch(0.45_0.18_150)]",
    icon: "medical",
  },
  {
    label: "Llamar a DAE",
    href: "tel:4231473",
    colorClass: "bg-[oklch(0.2_0.04_250)] text-[oklch(0.75_0.1_250)]",
    iconBgClass: "bg-[var(--primary)]",
    icon: "phone",
  },
  {
    label: "Ver Recursos",
    href: "/recursos-contactos",
    colorClass: "bg-[oklch(0.2_0.02_250)] text-[oklch(0.7_0.06_250)]",
    iconBgClass: "bg-[oklch(0.3_0.03_250)]",
    icon: "globe",
    disabled: false,
  },
];
