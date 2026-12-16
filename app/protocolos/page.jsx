"use client";

import { Suspense, createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Header from "../components/Header";
import { navItems } from "../data/home";
import ejeCinco from "../data/ejes/ejeCinco.json";
import ejeCuatro from "../data/ejes/ejeCuatro.json";
import ejeDiez from "../data/ejes/ejeDiez.json";
import ejeDos from "../data/ejes/ejeDos.json";
import ejeNueve from "../data/ejes/ejeNueve.json";
import ejeOcho from "../data/ejes/ejeOcho.json";
import ejeOnce from "../data/ejes/ejeOnce.json";
import ejeSeis from "../data/ejes/ejeSeis.json";
import ejeSiete from "../data/ejes/ejeSiete.json";
import ejeTres from "../data/ejes/ejeTres.json";
import ejeUno from "../data/ejes/ejeUno.json";
import introduccion from "../data/ejes/introduccion.json";
import FloatingEmergencyFab from "../components/FloatingEmergencyFab";
import ProtocolStepsPdfActions from "../components/ProtocolStepsPdfActions";
import ActaFormModal from "../components/anexos/ActaFormModal";
import ParaderoFormModal from "../components/protocolos/ParaderoFormModal";
import ActaSituacionesFormModal from "../components/protocolos/ActaSituacionesFormModal";
import ComunicadoEditable from "../components/protocolos/ComunicadoEditable";
import { anexos } from "../data/anexos";
import { getParaderoVariante } from "../data/paradero";
import { getComunicado } from "../data/comunicado";
import { apartadoDelProcedimiento, muestraActaSituaciones, textoDelPaso } from "../data/actaSituaciones";
import Link from "next/link";
import PageHeroBand from "../components/PageHeroBand";
import { CalendarCheck, Check, ChevronDown, Download, FilePen, Info, Lock, PhoneCall, Scale, ShieldCheck } from "lucide-react";
import EjeBanner from "../components/protocolos/EjeBanner";
import EjeSelector from "../components/protocolos/EjeSelector";
import { RoadmapCard, RoadmapCompact } from "../components/protocolos/RoadmapCard";
import TitleSelector from "../components/protocolos/TitleSelector";
import StyledSelect from "../components/protocolos/StyledSelect";
import { getEjeTheme } from "../components/protocolos/ejeTheme";
import { EjeIcon, SECTION_COLORS, SectionIcon, getEjeBrand } from "../components/brandIcons";
import {
  buildSearchKeywords,
  prepareFlexibleSearchIndex,
  searchFlexibleIndex,
} from "../lib/flexibleSearch";

const RAW_EJES = [
  ejeUno,
  ejeDos,
  ejeTres,
  ejeCuatro,
  ejeCinco,
  ejeSeis,
  ejeSiete,
  ejeOcho,
  ejeNueve,
  ejeDiez,
  ejeOnce,
];

const CATEGORY_KEYS = ["categorias", "subcategorias", "subcatergorias"];
const FILE_KEYS = ["archivo", "modelo_acta", "archivos", "files", "file", "adjunto", "adjuntos"];

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  return [value];
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isStepItem(item) {
  return isObject(item) && hasOwn(item, "paso");
}

function isStepBranch(item) {
  return isObject(item) && Array.isArray(item.pasos) && !isStepItem(item);
}

function formatKeyLabel(key) {
  const clean = String(key).replaceAll("_", " ").replaceAll("-", " ").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function formatIdentifierLabel(value) {
  const clean = String(value ?? "")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .trim();
  if (!clean) return "";
  return clean
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function sortByNumero(items) {
  return [...items].sort((a, b) => {
    const left = Number.parseFloat(String(a?.numero ?? "0").replace(",", "."));
    const right = Number.parseFloat(String(b?.numero ?? "0").replace(",", "."));
    return left - right;
  });
}

function normalizeEjes(data) {
  return sortByNumero(data).map((eje, ejeIndex) => {
    const subejes = Array.isArray(eje?.subejes) ? eje.subejes : [];
    const resolvedSubejes = subejes.length
      ? subejes
      : [
          {
            numero: eje.numero,
            nombre: "Protocolo general",
            pasos: eje.pasos,
            categorias: eje.categorias,
            informacion: eje.informacion,
            condicion: eje.condicion,
            _virtual: true,
          },
        ];

    return {
      ...eje,
      id: `eje-${ejeIndex}-${String(eje.numero ?? ejeIndex)}`,
      hasRealSubejes: subejes.length > 0,
      subejes: resolvedSubejes.map((subeje, subejeIndex) => ({
        ...subeje,
        id: `subeje-${ejeIndex}-${subejeIndex}-${String(subeje?.numero ?? subejeIndex)}`,
      })),
    };
  });
}

function normalizePreventiveActions(source) {
  if (!source) return null;
  if (Array.isArray(source)) return { intro: null, items: source };
  if (isObject(source)) return { intro: source.factores_protectores ?? null, items: toArray(source.acciones) };
  return null;
}

function extractStepGroups(pasosValue, pathPrefix) {
  if (!pasosValue) return [];
  const groups = [];

  if (Array.isArray(pasosValue)) {
    const steps = pasosValue.filter(isStepItem);
    if (steps.length) groups.push({ id: `${pathPrefix}/grupo-principal`, title: null, steps });
    return groups;
  }

  if (!isObject(pasosValue)) return groups;

  if (Array.isArray(pasosValue.pasos)) {
    const steps = pasosValue.pasos.filter(isStepItem);
    if (steps.length) {
      groups.push({
        id: `${pathPrefix}/pasos`,
        title: pasosValue.restriccion ?? pasosValue.titulo ?? null,
        steps,
      });
    }
  }

  for (const [key, value] of Object.entries(pasosValue)) {
    if (key === "pasos" || !Array.isArray(value)) continue;
    const steps = value.filter(isStepItem);
    if (!steps.length) continue;
    groups.push({ id: `${pathPrefix}/${key}`, title: formatKeyLabel(key), steps });
  }

  return groups;
}

function extractConditionBranchesFromPasos(pasosValue) {
  if (!Array.isArray(pasosValue)) return [];
  return pasosValue.filter(isStepBranch);
}

function getConditionEntries(node, path, selections = null) {
  if (!isObject(node)) return [];
  const rawConditionArray = toArray(node.condiciones).filter(isObject);
  const stepBranchConditions = extractConditionBranchesFromPasos(node.pasos);
  const allConditionBlocks = [...rawConditionArray, ...stepBranchConditions];

  if (!allConditionBlocks.length) return [];

  if (!selections || allConditionBlocks.length === 1) {
    return allConditionBlocks.map((condition, index) => ({ condition, index }));
  }

  const selectedKey = selections[path] ?? "0";
  const selectedIndex = Number.parseInt(selectedKey, 10);
  const resolvedIndex = Number.isNaN(selectedIndex) ? 0 : selectedIndex;
  const selectedCondition = allConditionBlocks[resolvedIndex];
  return selectedCondition ? [{ condition: selectedCondition, index: resolvedIndex }] : [];
}

function getActionBranches(node) {
  return toArray(node?.acciones).filter((item) => isObject(item) && (item.pasos || item.condiciones || item.condicion));
}

function shouldUseWeaponTypeSelector(node, actionBranches) {
  // Nodo "Presencia de arma en la escuela": se identifica por su clasificación, no por el número del eje
  return Array.isArray(node?.clasificacion) && node.clasificacion.length > 0 && actionBranches.length > 1;
}

function getActionEntries(node, path, selections = null) {
  const actionBranches = getActionBranches(node);
  if (!actionBranches.length) return [];

  if (!shouldUseWeaponTypeSelector(node, actionBranches)) {
    return actionBranches.map((action, index) => ({ action, index }));
  }

  if (!selections) return [];

  const selectedKey = selections[`${path}/acciones-selector`] ?? "";
  if (selectedKey === "") return [];

  const selectedIndex = Number.parseInt(selectedKey, 10);
  const resolvedIndex = Number.isNaN(selectedIndex) ? -1 : selectedIndex;
  const selectedAction = actionBranches[resolvedIndex];
  return selectedAction ? [{ action: selectedAction, index: resolvedIndex }] : [];
}

function collectStepEntries(node, basePath, conditionSelections = null) {
  if (!isObject(node)) return [];
  const entries = [];

  extractStepGroups(node.pasos, `${basePath}/pasos`).forEach((group) => {
    group.steps.forEach((step, index) => entries.push({ id: `${group.id}/step-${index}`, step }));
  });

  if (isObject(node.condicion)) {
    entries.push(...collectStepEntries(node.condicion, `${basePath}/condicion`, conditionSelections));
  }

  getConditionEntries(node, basePath, conditionSelections).forEach(({ condition, index }) => {
    entries.push(...collectStepEntries(condition, `${basePath}/condiciones/${index}`, conditionSelections));
  });

  getActionEntries(node, basePath, conditionSelections).forEach(({ action, index }) => {
    entries.push(...collectStepEntries(action, `${basePath}/acciones/${index}`, conditionSelections));
  });

  CATEGORY_KEYS.forEach((key) => {
    toArray(node[key]).forEach((child, index) => {
      entries.push(...collectStepEntries(child, `${basePath}/${key}/${index}`, conditionSelections));
    });
  });

  return entries;
}

function getFileRefsFromStep(step) {
  const refs = [];
  FILE_KEYS.forEach((key) => {
    const value = step?.[key];
    if (!value) return;
    if (typeof value === "string") {
      refs.push(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (typeof item === "string") refs.push(item);
        if (isObject(item) && typeof item.path === "string") refs.push(item.path);
        if (isObject(item) && typeof item.url === "string") refs.push(item.url);
        if (isObject(item) && typeof item.archivo === "string") refs.push(item.archivo);
      });
      return;
    }
    if (isObject(value) && typeof value.path === "string") refs.push(value.path);
    if (isObject(value) && typeof value.url === "string") refs.push(value.url);
  });
  return [...new Set(refs)];
}

function extractChildren(node) {
  const children = [];
  CATEGORY_KEYS.forEach((key) => {
    toArray(node?.[key]).forEach((child, index) => {
      children.push({
        key: `${key}-${index}-${String(child?.numero ?? child?.letra ?? index)}`,
        label: key,
        value: child,
      });
    });
  });
  return children;
}

function buildCategoryTitle(category) {
  if (!category) return "";
  const code = category.value?.numero ?? category.value?.letra ?? "S/N";
  const name = category.value?.nombre ?? "";
  if (name) return code !== "S/N" ? `${code} - ${name}` : name;
  return String(code);
}

function buildNodeTitle(node) {
  if (!isObject(node)) return "S/N";
  const code = node.numero ?? node.letra ?? "S/N";
  const name = node.nombre ?? "";
  if (name) return code !== "S/N" ? `${code} - ${name}` : name;
  return String(code);
}

function getConditionTitle(condition, index) {
  const rawTitle =
    condition.descripcion ??
    condition.condicion ??
    condition.restriccion ??
    condition.titulo ??
    condition.tipo ??
    condition.numero ??
    `Condicion ${index + 1}`;

  if (rawTitle === condition.tipo) {
    return formatIdentifierLabel(rawTitle);
  }

  return rawTitle;
}

function normalizeSimpleItems(source) {
  if (!source) return [];
  return toArray(source).map((item) => {
    if (typeof item === "string") return { descripcion: item };
    if (isObject(item)) return item;
    return { descripcion: String(item) };
  });
}

function sanitizeFileNameSegment(value) {
  return String(value ?? "")
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function getSelectedStepCondition(stepConditions, stepConditionPath, conditionSelections) {
  if (!stepConditions.length) return null;
  const selectedKey = conditionSelections[stepConditionPath] ?? "0";
  const selectedIndex = Number.parseInt(selectedKey, 10);
  const resolvedIndex = Number.isNaN(selectedIndex) ? 0 : selectedIndex;
  const selectedCondition = stepConditions[resolvedIndex] ?? stepConditions[0] ?? null;
  return selectedCondition ? { condition: selectedCondition, index: resolvedIndex } : null;
}

function buildProtocolPdfBlocks(node, path, conditionSelections, completedSteps = {}, title = null, depth = 0) {
  if (!isObject(node)) return [];

  const blocks = [];

  if (title) {
    blocks.push({ type: "heading", level: Math.min(6, depth + 2), text: title });
    blocks.push({ type: "spacer", height: 6 });
  }

  const stepGroups = extractStepGroups(node.pasos, `${path}/pasos`);
  stepGroups.forEach((group) => {
    if (group.title) {
      blocks.push({ type: "heading", level: Math.min(6, depth + 3), text: group.title });
    }

    group.steps.forEach((step, stepIndex) => {
      const stepId = `${group.id}/step-${stepIndex}`;
      const stepConditions = Array.isArray(step.condiciones) ? step.condiciones.filter(isObject) : [];
      const stepConditionPath = `${stepId}/condiciones`;
      const selectedStepConditionInfo = getSelectedStepCondition(stepConditions, stepConditionPath, conditionSelections);
      const selectedStepCondition = selectedStepConditionInfo?.condition ?? null;
      const files = getFileRefsFromStep(step).map((fileRef, fileIndex) => {
        const fileName = String(fileRef).split("/").filter(Boolean).pop();
        return fileName ?? `archivo ${fileIndex + 1}`;
      });

      blocks.push({
        type: "step",
        stepLabel: `Paso ${step.paso}`,
        // Mismo id que usa completedSteps en pantalla
        completed: Boolean(completedSteps?.[stepId]),
        description: step.descripcion ?? "",
        note: step.nota ?? "",
        actions: Array.isArray(step.acciones) ? step.acciones.map((action) => String(action)) : [],
        condition: selectedStepCondition
          ? {
              title: getConditionTitle(selectedStepCondition, selectedStepConditionInfo?.index ?? 0),
              actions: Array.isArray(selectedStepCondition.acciones)
                ? selectedStepCondition.acciones.map((action) => String(action))
                : [],
            }
          : null,
        criteria: Array.isArray(step.criterios)
          ? step.criterios.map((criterion, criterionIndex) => ({
              title: criterion?.tipo ?? `Criterio ${criterionIndex + 1}`,
              description: criterion?.descripcion ?? "",
            }))
          : [],
        files,
      });
    });
  });

  const conditionObject = isObject(node.condicion) ? node.condicion : null;
  if (conditionObject) {
    blocks.push(
      ...buildProtocolPdfBlocks(
        conditionObject,
        `${path}/condicion`,
        conditionSelections,
        completedSteps,
        conditionObject.condicion ? `Condicion: ${conditionObject.condicion}` : "Condicion",
        depth + 1
      )
    );
  }

  getConditionEntries(node, path, conditionSelections).forEach(({ condition, index }) => {
    blocks.push(
      ...buildProtocolPdfBlocks(
        condition,
        `${path}/condiciones/${index}`,
        conditionSelections,
        completedSteps,
        getConditionTitle(condition, index),
        depth + 1
      )
    );
  });

  getActionEntries(node, path, conditionSelections).forEach(({ action, index }) => {
    blocks.push(
      ...buildProtocolPdfBlocks(
        action,
        `${path}/acciones/${index}`,
        conditionSelections,
        completedSteps,
        action.condicion ?? action.descripcion ?? action.titulo ?? `Accion ${index + 1}`,
        depth + 1
      )
    );
  });

  extractChildren(node).forEach((child, index) => {
    blocks.push(
      ...buildProtocolPdfBlocks(
        child.value,
        `${path}/${child.label}/${index}`,
        conditionSelections,
        completedSteps,
        buildCategoryTitle(child),
        depth + 1
      )
    );
  });

  return blocks;
}

const PANEL_THEMES = {
  emerald: {
    numbered: true,
    container: "border-ds-green-600 bg-ds-green-100",
    title: "text-ds-green-800",
    chevron: "border-ds-green-700 text-ds-green-800",
    badge: "bg-ds-green-800 text-white",
    more: "border-ds-green-700 text-ds-green-800 hover:bg-white",
    focus: "focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)]",
  },
  rose: {
    numbered: false,
    container: "border-ds-red-200 border-l-[5px] border-l-ds-red-600 bg-ds-red-50",
    title: "text-ds-red-900",
    chevron: "border-ds-red-600 text-ds-red-800",
    bullet: "bg-ds-red-600",
    focus: "focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)]",
  },
  sky: {
    numbered: false,
    container: "border-ds-n-300 bg-ds-navy-100",
    title: "text-ds-navy-900",
    chevron: "border-ds-navy-900 text-ds-navy-900",
    bullet: "bg-ds-navy-900",
    focus: "focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)]",
  },
};

const PANEL_COLLAPSED_ITEMS = 3;

function PreventiveActionsPanel({ title, intro, items, defaultOpen = false, wrapperClassName = "", theme = "emerald", icon = null }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showAll, setShowAll] = useState(false);
  const bodyId = useId();
  if (!intro && !items?.length) return null;
  const themeClasses = PANEL_THEMES[theme] ?? PANEL_THEMES.emerald;
  const list = items ?? [];
  const canCollapse = themeClasses.numbered && list.length > PANEL_COLLAPSED_ITEMS;
  const visibleItems = canCollapse && !showAll ? list.slice(0, PANEL_COLLAPSED_ITEMS) : list;

  return (
    <div className={`overflow-hidden rounded-lg border-[1.5px] ${themeClasses.container} ${wrapperClassName}`.trim()}>
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-controls={bodyId}
        className={`flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[color-mix(in_srgb,white_40%,transparent)] focus-visible:outline-none md:px-5 ${themeClasses.focus} ${themeClasses.title}`}
      >
        {icon ? <SectionIcon type={icon} className="h-9 w-9" /> : null}
        <span className="min-w-0 flex-1 text-base font-bold leading-6 md:text-lg">{title}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] bg-white ${themeClasses.chevron}`}>
          <ChevronDown
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className={`transition-transform duration-150 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {isOpen ? (
        <div id={bodyId} className="space-y-4 px-4 pb-5 md:px-5">
          {intro ? <p className="text-base leading-6 text-ds-n-900">{intro}</p> : null}
          {visibleItems.length ? (
            <ol className="list-none space-y-4">
              {visibleItems.map((item, index) => (
                <li key={index} className="flex items-start gap-3 text-base leading-6 text-ds-n-900">
                  {themeClasses.numbered ? (
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${themeClasses.badge}`}
                    >
                      {index + 1}
                    </span>
                  ) : (
                    <span aria-hidden="true" className={`mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full ${themeClasses.bullet}`} />
                  )}
                  <span className="min-w-0">{item?.descripcion ?? String(item)}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {canCollapse ? (
            <button
              type="button"
              onClick={() => setShowAll((previous) => !previous)}
              aria-expanded={showAll}
              className={`inline-flex h-10 items-center gap-1.5 rounded-md border-[1.5px] bg-white px-3.5 text-sm font-bold focus-visible:shadow-ds-focus focus-visible:outline-none ${themeClasses.more}`}
            >
              {showAll ? "Ver menos" : `Ver las ${list.length} acciones`}
              <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className={showAll ? "rotate-180" : ""} />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// Frases del texto de introducción que se resaltan (con o sin coma/punto final)
const INTRO_HIGHLIGHT_PATTERN = /(Ley 9054,?|48 horas hábiles\.?)/;

const INTRO_KEY_FACTS = [
  {
    id: "ley",
    Icon: Scale,
    title: "Ley 9054",
    text: "Ampara y protege a quien activa el protocolo.",
    className: "border-l-4 border-ds-navy-900 bg-ds-navy-100",
    chipClassName: "bg-ds-navy-100",
  },
  {
    id: "plazo",
    Icon: CalendarCheck,
    title: "48 horas hábiles",
    text: "Plazo máximo para registrar cada activación en el GEI.",
    className: "bg-ds-amber-400",
    chipClassName: "bg-ds-amber-400",
  },
];

// Parte el texto con la regex (grupo de captura): las posiciones impares son las frases a resaltar
function renderIntroHighlights(text) {
  return String(text)
    .split(INTRO_HIGHLIGHT_PATTERN)
    .map((part, index) =>
      index % 2 === 1 ? (
        <mark
          key={index}
          className="rounded-[3px] bg-ds-amber-100 px-[3px] font-bold text-ds-navy-900 [-webkit-box-decoration-break:clone] [box-decoration-break:clone]"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
}

function ProtocolIntroduction({ data, collapsed = false, onToggleCollapsed }) {
  const [isOpen911, setIsOpen911] = useState(false);
  if (!isObject(data)) return null;

  const paragraphs = toArray(data.parrafos).filter(Boolean);
  const orientations = isObject(data.orientaciones_911) ? data.orientaciones_911 : null;
  const cases = toArray(orientations?.casos).filter(isObject);

  return (
    <div>
      {/* Debajo de la banda azul del encabezado. Plegada: fila compacta con chips; el botón es siempre el mismo nodo para no perder el foco */}
      <section
        id="protocolo-introduccion"
        className={`mt-5 rounded-lg border border-ds-n-200 bg-white p-5 shadow-ds-card ${collapsed ? "md:px-8 md:py-4" : "md:p-8"}`}
      >
        <div className={collapsed ? "flex flex-wrap items-center gap-x-6 gap-y-4" : "flex items-center justify-between gap-4"}>
          {data.titulo ? (
            <h2
              className={`flex min-w-0 items-center text-ds-navy-900 ${
                collapsed
                  ? "flex-1 gap-2.5 text-lg font-semibold leading-7 md:flex-none"
                  : "gap-[14px] text-lg font-bold leading-7 md:text-xl md:leading-7"
              }`}
            >
              <img
                src="/icons/icon-192.png"
                alt=""
                aria-hidden="true"
                className={`shrink-0 rounded-md ${collapsed ? "h-8 w-8" : "h-10 w-10 md:h-11 md:w-11"}`}
              />
              {data.titulo}
            </h2>
          ) : null}

          {collapsed ? (
            <ul className="order-last flex w-full list-none gap-2 md:order-none md:w-auto">
              {INTRO_KEY_FACTS.map(({ id, title, chipClassName }) => (
                <li key={id} className={`inline-flex h-7 items-center rounded-md px-2.5 text-sm font-semibold leading-5 text-ds-navy-900 ${chipClassName}`}>
                  {title}
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-controls="protocolo-introduccion"
            aria-label={collapsed ? "Mostrar introducción" : "Ocultar introducción"}
            className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ds-n-200 bg-white text-ds-navy-900 transition-colors duration-150 hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none"
          >
            <ChevronDown
              size={20}
              strokeWidth={2}
              aria-hidden="true"
              className={`transition-transform duration-150 motion-reduce:transition-none ${collapsed ? "" : "rotate-180"}`}
            />
          </button>
        </div>

        {!collapsed ? (
          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_516px] xl:items-center xl:gap-8">
            <div className="space-y-[18px]">
              {paragraphs.map((paragraph, index) => (
                <p key={`intro-${index}`} className="text-base leading-[25px] text-ds-n-900 md:text-[17px] md:leading-7">
                  {renderIntroHighlights(paragraph)}
                </p>
              ))}
            </div>

            {/* Datos clave: informativos, sin interacción */}
            <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-4 xl:flex xl:flex-col">
              {INTRO_KEY_FACTS.map(({ id, Icon, title, text, className }) => (
                <div key={id} className={`flex min-h-24 items-center gap-4 rounded-lg px-5 py-3.5 text-ds-navy-900 md:p-5 xl:min-h-[141px] xl:flex-1 ${className}`}>
                  <Icon className="h-7 w-7 shrink-0 md:h-8 md:w-8" strokeWidth={2} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[22px] font-bold leading-7 text-ds-navy-900 md:text-[26px] md:leading-8">{title}</p>
                    <p className="text-sm leading-5 text-ds-navy-900 md:text-base md:leading-6">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {orientations ? (
        <div className="mt-[17px] overflow-hidden rounded-lg border-[1.5px] border-l-[5px] border-ds-red-100 border-l-ds-red-600 bg-ds-red-50 md:mt-[26px]">
          <button
            type="button"
            onClick={() => setIsOpen911((previous) => !previous)}
            aria-expanded={isOpen911}
            aria-controls="orientaciones-911"
            className="flex w-full items-center gap-4 py-6 pl-[11px] pr-4 text-left md:pl-[23px] md:pr-6 transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--ds-red-100)_50%,transparent)] focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600),inset_0_0_0_5px_var(--ds-white)] focus-visible:outline-none motion-reduce:transition-none md:min-h-[97px]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ds-red-600 text-white">
              <PhoneCall size={24} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-ds-red-800">Información crítica</span>
              <span className="mt-1 block text-base font-semibold leading-6 text-ds-n-900 md:text-[17px] md:leading-[26px]">
                {orientations.descripcion ?? "Orientaciones para comunicarse con el 911"}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-[30px]">
              <span
                aria-hidden="true"
                className="hidden h-[30px] w-[60px] items-center justify-center rounded bg-ds-red-600 text-lg font-bold leading-none text-white md:flex"
              >
                911
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ds-red-600 bg-white text-ds-navy-900">
                <ChevronDown
                  size={20}
                  strokeWidth={2}
                  aria-hidden="true"
                  className={`transition-transform duration-150 motion-reduce:transition-none ${isOpen911 ? "rotate-180" : ""}`}
                />
              </span>
            </span>
          </button>

          {isOpen911 ? (
            <div id="orientaciones-911" className="grid gap-4 border-t border-ds-red-100 p-6 lg:grid-cols-2 lg:gap-5">
              {cases.map((item, index) => {
                const datos = toArray(item.datos_a_brindar);
                return (
                  <article key={`911-${index}`} className="rounded-lg border border-ds-n-200 bg-white p-5">
                    <h3 className="text-lg font-bold leading-6 text-ds-navy-900">{item.titulo}</h3>
                    {item.indicacion ? (
                      <div className="mt-3 flex gap-2.5 rounded-md bg-ds-navy-100 p-3 text-ds-navy-900">
                        <Info size={20} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0" />
                        <p className="text-base font-medium leading-6 text-ds-navy-900">{item.indicacion}</p>
                      </div>
                    ) : null}
                    {datos.length ? (
                      <>
                        <p className="mt-6 text-[13px] font-bold uppercase leading-4 tracking-[1.4px] text-ds-n-600">Datos a brindar</p>
                        <ul className="mt-3 list-none space-y-2">
                          {datos.map((dato, datoIndex) => (
                            <li key={`911-${index}-${datoIndex}`} className="flex gap-3 text-base leading-6 text-ds-n-900">
                              <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ds-red-600" />
                              <span className="min-w-0">{dato}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const EjeThemeContext = createContext(null);
// Abre el formulario online de un paso (ej.: acta del Anexo I): ({ formulario, stepId, label, archivo }, botón que lo abrió)
const StepFormContext = createContext(null);
// Marca un paso como completado desde su propio contenido (ej.: comunicado editable): (stepId)
const StepCompleteContext = createContext(null);
const actaAnexo = anexos.find((anexo) => anexo.formulario === "acta") ?? null;
// Formularios online que puede abrir un paso con la clave `formulario`: texto del botón del paso
const STEP_FORMS = {
  acta: { buttonLabel: "Completar acta" },
  paradero: { buttonLabel: "Completar informe" },
};

function ProtocolNode({
  node,
  title,
  isRoot = false,
  path,
  stepIdsByGroup,
  stepOrderById,
  completedSteps,
  onToggleStep,
  conditionSelections,
  onConditionSelection,
}) {
  const ejeTheme = useContext(EjeThemeContext) ?? getEjeTheme(null);
  const onOpenStepForm = useContext(StepFormContext);
  const onCompleteStep = useContext(StepCompleteContext);
  if (!isObject(node)) return null;

  const actions = normalizePreventiveActions(node.acciones_preventivas ?? node.accionesPreventivas);
  const stepGroups = extractStepGroups(node.pasos, `${path}/pasos`);

  const conditionObject = isObject(node.condicion) ? node.condicion : null;
  const allConditionEntries = getConditionEntries(node, path, null);
  const allConditionBlocks = allConditionEntries.map((entry) => entry.condition);
  const hasConditionSelector = allConditionBlocks.length > 1;
  const selectedConditionKey = conditionSelections[path] ?? (allConditionBlocks.length ? "0" : "");
  const conditionEntries = getConditionEntries(node, path, conditionSelections);

  const actionBranches = getActionBranches(node);
  const hasWeaponTypeSelector = shouldUseWeaponTypeSelector(node, actionBranches);
  const selectedWeaponTypeKey = conditionSelections[`${path}/acciones-selector`] ?? "";
  const actionEntries = getActionEntries(node, path, conditionSelections);
  const children = extractChildren(node);

  return (
    <section className={isRoot ? "space-y-6" : "space-y-4 rounded-lg border border-ds-n-200 bg-white p-4 md:p-6"}>
      {title ? (
        <header>
          <h3 className={`${isRoot ? "text-xl leading-7 md:text-2xl md:leading-8" : "text-lg leading-6"} font-bold text-ds-navy-900`}>{title}</h3>
          {node.nombre && title !== node.nombre ? <p className="mt-1 text-base leading-6 text-ds-n-700">{node.nombre}</p> : null}
        </header>
      ) : null}

      <PreventiveActionsPanel
        title="Acciones preventivas"
        icon="actividades"
        intro={actions?.intro}
        items={actions?.items}
      />

      {stepGroups.map((group, groupIndex) => {
        const stepIds = stepIdsByGroup[group.id] ?? [];
        const orderedIds = stepOrderById.__ordered ?? [];
        return (
          <div key={`${group.id}-${groupIndex}`} className="space-y-3">
            {group.title ? <h4 className="text-base font-bold leading-6 text-ds-navy-900">{group.title}</h4> : null}
            <ol className="list-none space-y-4">
              {group.steps.map((step, stepIndex) => {
                const stepId = stepIds[stepIndex];
                const order = stepOrderById[stepId];
                const previousId = order > 0 ? orderedIds[order - 1] : null;
                const isChecked = Boolean(completedSteps?.[stepId]);
                const isEnabled = order === 0 || (previousId ? completedSteps?.[previousId] : false);
                const state = isChecked ? "done" : isEnabled ? "current" : "locked";
                const isLastOverall = order === orderedIds.length - 1;
                const isLastInGroup = stepIndex === group.steps.length - 1;
                const previousPaso = stepIndex > 0 ? group.steps[stepIndex - 1]?.paso : null;
                // Informe de paradero: el PDF en blanco se baja desde su formulario ("Completar informe"), no como archivo del paso
                const files = step.formulario === "paradero" ? [] : getFileRefsFromStep(step);
                const stepConditions = Array.isArray(step.condiciones) ? step.condiciones.filter(isObject) : [];
                const hasStepConditions = stepConditions.length > 0;
                const stepConditionPath = `${stepId ?? `${group.id}/fallback-${stepIndex}`}/condiciones`;
                const stepSelectedConditionKey = conditionSelections[stepConditionPath] ?? "0";
                const stepSelectedConditionIndex = Number.parseInt(stepSelectedConditionKey, 10);
                const resolvedStepConditionIndex = Number.isNaN(stepSelectedConditionIndex) ? 0 : stepSelectedConditionIndex;
                const selectedStepCondition = hasStepConditions
                  ? stepConditions[resolvedStepConditionIndex] ?? stepConditions[0]
                  : null;

                const cardClassName =
                  state === "current"
                    ? "border-2 border-ds-navy-900 bg-white shadow-ds-card"
                    : state === "done"
                    ? "border border-ds-n-200 bg-white"
                    : "border-[1.5px] border-dashed border-ds-n-300 bg-ds-navy-50";
                const nodeStyle =
                  state === "locked"
                    ? { backgroundColor: "#fff", color: "var(--ds-navy-900)" }
                    : { backgroundColor: ejeTheme.color, color: ejeTheme.on };
                const nodeClassName = `absolute left-0 top-4 flex h-9 w-9 items-center justify-center rounded-full border-2 border-ds-navy-900 text-sm font-bold ${
                  state === "current" ? "shadow-[0_0_0_3px_#fff,0_0_0_5px_var(--ds-navy-900)]" : ""
                }`;
                const nodeIcon =
                  state === "done" ? (
                    <Check size={18} strokeWidth={3} aria-hidden="true" />
                  ) : state === "current" ? (
                    <span aria-hidden="true">{step.paso}</span>
                  ) : (
                    <Lock size={16} strokeWidth={2} aria-hidden="true" />
                  );

                return (
                  <li key={stepId ?? `${group.id}-fallback-${stepIndex}`} className="relative pl-14 md:pl-16" aria-current={state === "current" ? "step" : undefined}>
                    {!isLastInGroup ? (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-4 left-[16.5px] top-[52px] w-[3px] rounded-full"
                        style={{ backgroundColor: isChecked ? ejeTheme.color : "var(--ds-n-300)" }}
                      />
                    ) : null}
                    {state === "done" ? (
                      <button
                        type="button"
                        onClick={() => onToggleStep(stepId)}
                        aria-label={`Paso ${step.paso} completado. Reabrir este paso y los siguientes`}
                        title="Reabrir este paso"
                        className={`${nodeClassName} focus-visible:shadow-ds-focus focus-visible:outline-none`}
                        style={nodeStyle}
                      >
                        {nodeIcon}
                      </button>
                    ) : (
                      <span className={nodeClassName} style={nodeStyle}>
                        {nodeIcon}
                      </span>
                    )}

                    <div className={`rounded-lg p-4 md:p-5 ${cardClassName}`}>
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-base font-bold leading-6 text-ds-navy-900">Paso {step.paso}</h4>
                        {state === "done" ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-ds-green-100 px-2 py-0.5 text-xs font-bold leading-5 text-ds-green-800">
                            <Check size={14} strokeWidth={3} aria-hidden="true" />
                            Completado
                          </span>
                        ) : state === "current" ? (
                          <span className="shrink-0 rounded-md bg-ds-navy-900 px-2.5 py-1 text-xs font-bold uppercase leading-4 tracking-[0.06em] text-white">
                            Paso actual
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-ds-n-700 bg-white px-2 py-0.5 text-xs font-bold leading-5 text-ds-n-700">
                            <Lock size={12} strokeWidth={2.5} aria-hidden="true" />
                            Bloqueado
                          </span>
                        )}
                      </div>

                      <p className={`mt-2 text-base leading-6 ${state === "locked" ? "text-ds-n-700" : "text-ds-n-900"}`}>{step.descripcion}</p>

                      {state === "locked" ? (
                        <p className="mt-3 flex items-center gap-2 text-xs font-medium leading-4 text-ds-n-700">
                          <Lock size={14} strokeWidth={2} aria-hidden="true" />
                          {previousPaso ? `Se desbloquea al completar el paso ${previousPaso}.` : "Se desbloquea al completar el paso anterior."}
                        </p>
                      ) : (
                        <div className="mt-3 space-y-4">
                          {step.nota ? (
                            <p className="rounded-md border-l-[5px] border-ds-amber-400 bg-ds-amber-100 p-3 text-sm leading-5 text-ds-amber-800">
                              <span className="font-bold">Nota: </span>
                              {step.nota}
                            </p>
                          ) : null}

                          {/* Paso con comunicado editable: el mensaje se completa y se usa acá, en lugar de la lista de acciones */}
                          {getComunicado(step.comunicado) ? (
                            <ComunicadoEditable
                              comunicado={getComunicado(step.comunicado)}
                              accentColor={ejeTheme.color}
                              step={
                                onCompleteStep
                                  ? { label: `Paso ${step.paso}`, done: isChecked, onComplete: () => onCompleteStep(stepId) }
                                  : null
                              }
                            />
                          ) : Array.isArray(step.acciones) && step.acciones.length ? (
                            <div>
                              <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Acciones</p>
                              <ul className="mt-2 list-none space-y-1.5">
                                {step.acciones.map((action, actionIndex) => (
                                  <li key={actionIndex} className="flex gap-3 text-base leading-6 text-ds-n-900">
                                    <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-[2px]" style={{ backgroundColor: ejeTheme.color, boxShadow: "0 0 0 1px var(--ds-navy-900)" }} />
                                    <span className="min-w-0">{String(action)}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}

                          {hasStepConditions ? (
                            <div className="space-y-2">
                              <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Condiciones</p>
                              {stepConditions.length > 1 ? (
                                <div className="flex flex-wrap gap-2">
                                  {stepConditions.map((condition, conditionIndex) => {
                                    const isActive =
                                      (stepConditions[resolvedStepConditionIndex] ? resolvedStepConditionIndex : 0) === conditionIndex;
                                    return (
                                      <button
                                        key={`${stepConditionPath}-option-${conditionIndex}`}
                                        type="button"
                                        aria-pressed={isActive}
                                        onClick={() => onConditionSelection(stepConditionPath, String(conditionIndex))}
                                        className={`min-h-10 rounded-md border-[1.5px] px-3 py-1.5 text-left text-sm font-bold focus-visible:shadow-ds-focus focus-visible:outline-none ${
                                          isActive
                                            ? "border-ds-navy-900 bg-ds-navy-900 text-white"
                                            : "border-ds-n-300 bg-white text-ds-navy-900 hover:border-ds-navy-900"
                                        }`}
                                      >
                                        {getConditionTitle(condition, conditionIndex)}
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : null}
                              {selectedStepCondition ? (
                                <div className="rounded-md border border-ds-n-200 bg-ds-navy-50 p-3">
                                  <p className="text-base font-bold leading-6 text-ds-navy-900">
                                    {getConditionTitle(
                                      selectedStepCondition,
                                      stepConditions[resolvedStepConditionIndex] ? resolvedStepConditionIndex : 0
                                    )}
                                  </p>
                                  {/* Condición con comunicado editable (ej.: modelo de comunicación institucional del 11.2) */}
                                  {getComunicado(selectedStepCondition.comunicado) ? (
                                    <div className="mt-3">
                                      {/* `key`: cada modelo del paso tiene su propio estado (lo escrito en uno no pasa al otro) */}
                                      <ComunicadoEditable
                                        key={selectedStepCondition.comunicado}
                                        comunicado={getComunicado(selectedStepCondition.comunicado)}
                                        accentColor={ejeTheme.color}
                                        step={
                                          onCompleteStep
                                            ? { label: `Paso ${step.paso}`, done: isChecked, onComplete: () => onCompleteStep(stepId) }
                                            : null
                                        }
                                      />
                                    </div>
                                  ) : Array.isArray(selectedStepCondition.acciones) ? (
                                    <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-6 text-ds-n-900">
                                      {selectedStepCondition.acciones.map((action, index) => (
                                        <li key={index}>{String(action)}</li>
                                      ))}
                                    </ul>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          {Array.isArray(step.criterios) && step.criterios.length ? (
                            <div className="space-y-2">
                              <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Criterios especiales</p>
                              {step.criterios.map((criterion, criterionIndex) => (
                                <div key={criterionIndex} className="rounded-md border border-ds-n-200 bg-ds-navy-50 p-3">
                                  <p className="text-base font-bold leading-6 text-ds-navy-900">{criterion.tipo ?? `Criterio ${criterionIndex + 1}`}</p>
                                  <p className="text-base leading-6 text-ds-n-900">{criterion.descripcion}</p>
                                </div>
                              ))}
                            </div>
                          ) : null}

                          {/* Paso que se resuelve con un formulario online (acta del Anexo I, informe de paradero): se abre en un modal sin salir de la página */}
                          {STEP_FORMS[step.formulario] && onOpenStepForm ? (
                            <button
                              type="button"
                              onClick={(event) =>
                                onOpenStepForm({ formulario: step.formulario, stepId, label: `Paso ${step.paso}`, archivo: step.archivo }, event.currentTarget)
                              }
                              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border-2 border-ds-navy-900 bg-white px-5 text-sm font-bold text-ds-navy-900 hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
                            >
                              <FilePen size={18} strokeWidth={2} aria-hidden="true" />
                              {STEP_FORMS[step.formulario].buttonLabel}
                            </button>
                          ) : null}

                          {files.length ? (
                            <div className="space-y-2">
                              <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Archivos descargables</p>
                              <div className="flex flex-wrap gap-2">
                                {files.map((fileRef, fileIndex) => {
                                  const fileName = String(fileRef).split("/").filter(Boolean).pop();
                                  return (
                                    <a
                                      key={`${fileRef}-${fileIndex}`}
                                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border-2 border-ds-navy-900 px-3 py-1.5 text-sm font-bold text-ds-navy-900 hover:bg-ds-navy-100 focus-visible:shadow-ds-focus focus-visible:outline-none"
                                      href={`/api/descargas?ref=${encodeURIComponent(fileRef)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <Download size={16} strokeWidth={2} aria-hidden="true" />
                                      Descargar {fileName ?? `archivo ${fileIndex + 1}`}
                                    </a>
                                  );
                                })}
                              </div>
                            </div>
                          ) : null}
                        </div>
                      )}

                      {state === "current" ? (
                        <button
                          type="button"
                          onClick={() => onToggleStep(stepId)}
                          className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-ds-navy-900 px-5 text-sm font-bold text-white hover:bg-ds-navy-800 focus-visible:shadow-ds-focus focus-visible:outline-none md:inline-flex md:w-auto"
                        >
                          <Check size={18} strokeWidth={2.5} aria-hidden="true" />
                          <span className="md:hidden">{isLastOverall ? "Completar protocolo" : "Completar y continuar"}</span>
                          <span className="hidden md:inline">
                            {isLastOverall ? "Marcar como completado y finalizar" : "Marcar como completado y continuar"}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}

      {conditionObject ? (
        <ProtocolNode
          node={conditionObject}
          title={conditionObject.condicion ? `Condicion: ${conditionObject.condicion}` : "Condicion"}
          path={`${path}/condicion`}
          stepIdsByGroup={stepIdsByGroup}
          stepOrderById={stepOrderById}
          completedSteps={completedSteps}
          onToggleStep={onToggleStep}
          conditionSelections={conditionSelections}
          onConditionSelection={onConditionSelection}
        />
      ) : null}

      {hasConditionSelector ? (
        <div className="rounded-lg border border-ds-n-200 bg-ds-navy-100 p-4" style={{ borderLeftColor: SECTION_COLORS.purple, borderLeftWidth: 6 }}>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-ds-navy-800">Elegi una condicion</p>
          <StyledSelect id={`${path}-condiciones`} value={selectedConditionKey} onChange={(event) => onConditionSelection(path, event.target.value)}>
            {allConditionBlocks.map((condition, index) => (
              <option key={`${path}-cond-${index}`} value={String(index)}>
                {getConditionTitle(condition, index)}
              </option>
            ))}
          </StyledSelect>
        </div>
      ) : null}

      {conditionEntries.map(({ condition, index }) => (
        <ProtocolNode
          key={`${path}/condiciones/${index}`}
          node={condition}
          title={getConditionTitle(condition, index)}
          path={`${path}/condiciones/${index}`}
          stepIdsByGroup={stepIdsByGroup}
          stepOrderById={stepOrderById}
          completedSteps={completedSteps}
          onToggleStep={onToggleStep}
          conditionSelections={conditionSelections}
          onConditionSelection={onConditionSelection}
        />
      ))}

      {hasWeaponTypeSelector ? (
        <div className="rounded-lg border border-ds-n-200 bg-ds-navy-100 p-4" style={{ borderLeftColor: SECTION_COLORS.purple, borderLeftWidth: 6 }}>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-ds-navy-800">Tipo de arma</p>
          <StyledSelect
            id={`${path}-tipo-arma`}
            value={selectedWeaponTypeKey}
            onChange={(event) => onConditionSelection(`${path}/acciones-selector`, event.target.value)}
          >
            <option value="">Selecciona un arma</option>
            {actionBranches.map((action, index) => (
              <option key={`${path}-arma-${index}`} value={String(index)}>
                {action.condicion ?? action.descripcion ?? action.titulo ?? `Opcion ${index + 1}`}
              </option>
            ))}
          </StyledSelect>
        </div>
      ) : null}

      {actionEntries.map(({ action, index }) => (
        <ProtocolNode
          key={`${path}/acciones/${index}`}
          node={action}
          title={action.condicion ?? action.descripcion ?? action.titulo ?? `Accion ${index + 1}`}
          path={`${path}/acciones/${index}`}
          stepIdsByGroup={stepIdsByGroup}
          stepOrderById={stepOrderById}
          completedSteps={completedSteps}
          onToggleStep={onToggleStep}
          conditionSelections={conditionSelections}
          onConditionSelection={onConditionSelection}
        />
      ))}

      {children.map((child, index) => (
        <ProtocolNode
          key={child.key}
          node={child.value}
          title={buildCategoryTitle(child)}
          path={`${path}/${child.label}/${index}`}
          stepIdsByGroup={stepIdsByGroup}
          stepOrderById={stepOrderById}
          completedSteps={completedSteps}
          onToggleStep={onToggleStep}
          conditionSelections={conditionSelections}
          onConditionSelection={onConditionSelection}
        />
      ))}
    </section>
  );
}

function ProtocolosPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ejes = useMemo(() => normalizeEjes(RAW_EJES), []);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEjeId, setSelectedEjeId] = useState("");
  const [selectedSubejeId, setSelectedSubejeId] = useState("");
  // Elección manual de plegar/expandir la introducción; solo vale para el eje en el que se hizo
  const [introOverride, setIntroOverride] = useState(null);
  const [selectedCategoryBySubeje, setSelectedCategoryBySubeje] = useState({});
  const [selectedSubcategoryByCategoryScope, setSelectedSubcategoryByCategoryScope] = useState({});
  const [conditionSelections, setConditionSelections] = useState({});
  const [completedByScope, setCompletedByScope] = useState({});
  // Formulario online abierto desde un paso: { formulario, stepId, label, archivo, scopeKey }. Se desmonta al cerrar (privacidad de los datos)
  const [stepForm, setStepForm] = useState(null);
  // Botón que abrió el formulario: recibe el foco al cerrar
  const stepFormTriggerRef = useRef(null);
  // Acta para registro de situaciones emergentes: precarga tomada del procedimiento al abrirla ({ ejeNumero, eje,
  // situacion, pasos }). Se desmonta al cerrar (privacidad de los datos). No marca pasos de la Hoja de ruta.
  const [actaSituaciones, setActaSituaciones] = useState(null);
  const actaSituacionesTriggerRef = useRef(null);
  const bannerRef = useRef(null);

  const selectedEje = useMemo(() => ejes.find((eje) => eje.id === selectedEjeId) ?? null, [ejes, selectedEjeId]);
  // Plegada por defecto, salvo que el usuario la haya alternado a mano en ese mismo eje
  const isIntroCollapsed = introOverride?.ejeId === selectedEjeId ? introOverride.collapsed : true;
  const subejes = selectedEje?.subejes ?? [];
  const showSubejeSelector = Boolean(selectedEje?.hasRealSubejes && subejes.length);
  const selectedSubeje = useMemo(() => {
    if (!selectedEje) return null;
    const matched = subejes.find((subeje) => subeje.id === selectedSubejeId);
    if (matched) return matched;
    return showSubejeSelector ? null : subejes[0] ?? null;
  }, [selectedEje, subejes, selectedSubejeId, showSubejeSelector]);

  const categoryOptions = useMemo(() => (selectedSubeje ? extractChildren(selectedSubeje) : []), [selectedSubeje]);
  const categoryScopeKey = selectedSubeje?.id ?? "";
  const selectedCategoryKey = selectedCategoryBySubeje[categoryScopeKey] ?? "";
  const activeCategory = useMemo(() => {
    if (!categoryOptions.length) return null;
    return categoryOptions.find((category) => category.key === selectedCategoryKey) ?? categoryOptions[0];
  }, [categoryOptions, selectedCategoryKey]);

  const subcategoryOptions = useMemo(() => (activeCategory ? extractChildren(activeCategory.value) : []), [activeCategory]);
  const subcategoryScopeKey = `${categoryScopeKey}::${activeCategory?.key ?? "sin-categoria"}`;
  const selectedSubcategoryKey = selectedSubcategoryByCategoryScope[subcategoryScopeKey] ?? "";
  const activeSubcategory = useMemo(() => {
    if (!subcategoryOptions.length) return null;
    return subcategoryOptions.find((subcategory) => subcategory.key === selectedSubcategoryKey) ?? subcategoryOptions[0];
  }, [subcategoryOptions, selectedSubcategoryKey]);

  const protocolNode = useMemo(() => {
    if (!selectedSubeje) return null;
    if (activeSubcategory?.value) return activeSubcategory.value;
    if (activeCategory?.value) return activeCategory.value;
    return selectedSubeje;
  }, [selectedSubeje, activeCategory, activeSubcategory]);

  const protocolTitle = useMemo(() => {
    if (activeSubcategory) return buildCategoryTitle(activeSubcategory);
    if (activeCategory) return buildCategoryTitle(activeCategory);
    const code = selectedSubeje?.numero ?? "General";
    const name = selectedSubeje?.nombre ?? "";
    return name ? `${code} - ${name}` : String(code);
  }, [activeCategory, activeSubcategory, selectedSubeje]);

  const scopeKey = `${selectedEje?.id ?? "sin-eje"}::${selectedSubeje?.id ?? "sin-subeje"}::${activeCategory?.key ?? "all"}::${activeSubcategory?.key ?? "all"}`;

  const selectedSubejeTitle = useMemo(() => {
    const code = selectedSubeje?.numero ?? "General";
    const name = selectedSubeje?.nombre ?? "";
    return name ? `${code} - ${name}` : String(code);
  }, [selectedSubeje]);

  const protocolPdfFilename = useMemo(() => {
    const ejeSegment = sanitizeFileNameSegment(`eje-${selectedEje?.numero ?? "general"}`);
    const subejeSegment = sanitizeFileNameSegment(selectedSubejeTitle || "subeje");
    return `protocolos-${ejeSegment}-${subejeSegment || "documento"}.pdf`;
  }, [selectedEje?.numero, selectedSubejeTitle]);

  const allSteps = useMemo(
    () => (protocolNode ? collectStepEntries(protocolNode, `${scopeKey}/root`, conditionSelections) : []),
    [protocolNode, scopeKey, conditionSelections]
  );

  const stepIdsByGroup = useMemo(() => {
    if (!protocolNode) return {};
    const map = {};

    const fillMap = (node, path) => {
      if (!isObject(node)) return;
      extractStepGroups(node.pasos, `${path}/pasos`).forEach((group) => {
        map[group.id] = group.steps.map((_, index) => `${group.id}/step-${index}`);
      });
      if (isObject(node.condicion)) fillMap(node.condicion, `${path}/condicion`);
      getConditionEntries(node, path, conditionSelections).forEach(({ condition, index }) => {
        fillMap(condition, `${path}/condiciones/${index}`);
      });
      getActionEntries(node, path, conditionSelections).forEach(({ action, index }) => {
        fillMap(action, `${path}/acciones/${index}`);
      });
      CATEGORY_KEYS.forEach((key) => toArray(node[key]).forEach((item, index) => fillMap(item, `${path}/${key}/${index}`)));
    };

    fillMap(protocolNode, `${scopeKey}/root`);
    return map;
  }, [protocolNode, scopeKey, conditionSelections]);

  const completedSteps = completedByScope[scopeKey] ?? {};

  // Depende del avance: cada paso del PDF sale marcado como completado o pendiente
  const protocolPdfBlocks = useMemo(() => {
    if (!selectedEje || !selectedSubeje || !protocolNode) return [];

    const blocks = [];

    if (protocolTitle && protocolTitle !== selectedSubejeTitle) {
      blocks.push({
        type: "paragraph",
        text: `Vista actual: ${protocolTitle}`,
        spaceAfter: 6,
      });
    }

    blocks.push(...buildProtocolPdfBlocks(protocolNode, `${scopeKey}/root`, conditionSelections, completedByScope[scopeKey] ?? {}));

    return blocks;
  }, [completedByScope, conditionSelections, protocolNode, protocolTitle, scopeKey, selectedEje, selectedSubeje, selectedSubejeTitle]);


  const stepOrderById = useMemo(() => {
    const map = { __ordered: allSteps.map((entry) => entry.id) };
    allSteps.forEach((entry, index) => {
      map[entry.id] = index;
    });
    return map;
  }, [allSteps]);

  const completedCount = allSteps.reduce((acc, entry) => acc + (completedSteps[entry.id] ? 1 : 0), 0);
  const progressPercent = allSteps.length ? Math.round((completedCount / allSteps.length) * 100) : 0;

  useEffect(() => {
    const ejeParam = String(searchParams.get("eje") ?? "").trim();
    if (!ejeParam) return;

    const matchedEje = ejes.find((item) => String(item?.numero ?? "").trim() === ejeParam);
    if (!matchedEje) return;

    const subejeParam = String(searchParams.get("subeje") ?? "").trim();
    const matchedSubeje = subejeParam
      ? matchedEje.subejes?.find((item) => String(item?.numero ?? "").trim() === subejeParam) ?? null
      : null;

    // Sin ?subeje= se comporta como el selector manual: con subejes reales queda sin selección.
    const defaultSubejeId = matchedEje.hasRealSubejes ? "" : matchedEje.subejes?.[0]?.id ?? "";
    const nextEjeId = matchedEje.id;
    const nextSubejeId = matchedSubeje?.id ?? defaultSubejeId;

    setSelectedEjeId((current) => (current === nextEjeId ? current : nextEjeId));
    setSelectedSubejeId((current) => (current === nextSubejeId ? current : nextSubejeId));

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("eje");
    nextParams.delete("subeje");
    const nextQuery = nextParams.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }, [ejes, pathname, router, searchParams]);

  const handleSelectEje = (ejeId) => {
    const nextEje = ejes.find((item) => item.id === ejeId);
    setSelectedEjeId(ejeId);
    setSelectedSubejeId(nextEje?.hasRealSubejes ? "" : nextEje?.subejes?.[0]?.id ?? "");
    setConditionSelections({});
  };

  const handleSelectSubeje = (subejeId) => {
    setSelectedSubejeId(subejeId);
    setConditionSelections({});
  };

  const handleToggleStep = (stepId) => {
    if (!stepId) return;
    setCompletedByScope((previous) => {
      const current = { ...(previous[scopeKey] ?? {}) };
      const currentOrder = stepOrderById[stepId];
      if (currentOrder === undefined) return previous;
      const orderedIds = stepOrderById.__ordered ?? [];
      const currentlyChecked = Boolean(current[stepId]);

      if (currentlyChecked) {
        orderedIds.slice(currentOrder).forEach((id) => {
          delete current[id];
        });
      } else {
        const previousId = currentOrder > 0 ? orderedIds[currentOrder - 1] : null;
        const canCheck = currentOrder === 0 || (previousId && current[previousId]);
        if (!canCheck) return previous;
        current[stepId] = true;
      }

      return { ...previous, [scopeKey]: current };
    });
  };

  // Marca un paso como completado (sin desmarcarlo si ya lo estaba), solo si el anterior está completo
  const handleCompleteStep = (stepScopeKey, stepId) => {
    if (!stepId || stepScopeKey !== scopeKey) return;
    setCompletedByScope((previous) => {
      const current = { ...(previous[scopeKey] ?? {}) };
      const currentOrder = stepOrderById[stepId];
      if (currentOrder === undefined || current[stepId]) return previous;
      const previousId = currentOrder > 0 ? (stepOrderById.__ordered ?? [])[currentOrder - 1] : null;
      if (currentOrder > 0 && !(previousId && current[previousId])) return previous;
      current[stepId] = true;
      return { ...previous, [scopeKey]: current };
    });
  };

  const handleOpenStepForm = (form, trigger) => {
    stepFormTriggerRef.current = trigger;
    setStepForm({ ...form, scopeKey });
  };

  const handleCloseStepForm = () => {
    setStepForm(null);
    requestAnimationFrame(() => {
      stepFormTriggerRef.current?.focus();
      stepFormTriggerRef.current = null;
    });
  };

  // Procedimiento abierto: decide si va "Confeccionar acta" (no en los apartados del Anexo I) y precarga la situación
  const apartado = selectedEje && selectedSubeje
    ? apartadoDelProcedimiento({
        eje: selectedEje,
        subeje: selectedSubeje,
        categoria: activeCategory?.value ?? null,
        subcategoria: activeSubcategory?.value ?? null,
      })
    : null;
  // Sin eje o situación no hay acta que confeccionar: no se muestra el botón
  const handleOpenActaSituaciones =
    muestraActaSituaciones(apartado?.codigo) && apartado.situacion && selectedEje?.nombre
      ? (trigger) => {
          actaSituacionesTriggerRef.current = trigger;
          setActaSituaciones({
            ejeNumero: selectedEje.numero,
            eje: `${selectedEje.numero} – ${selectedEje.nombre}`,
            situacion: apartado.situacion,
            etiqueta: apartado.etiqueta,
            nombre: apartado.nombre,
            // Pasos de la vista actual (ramas, condiciones y tipo de arma elegidos), con su número del protocolo
            pasos: allSteps.map((entry) => {
              const stepConditions = Array.isArray(entry.step.condiciones) ? entry.step.condiciones.filter(isObject) : [];
              const selected = getSelectedStepCondition(stepConditions, `${entry.id}/condiciones`, conditionSelections);
              const condicion = selected
                ? {
                    titulo: getConditionTitle(selected.condition, stepConditions[selected.index] ? selected.index : 0),
                    acciones: selected.condition.comunicado ? [] : selected.condition.acciones,
                  }
                : null;
              return {
                numero: String(entry.step.paso ?? "").trim(),
                texto: textoDelPaso(entry.step, condicion),
                // Marcado como completado en la Hoja de ruta
                completado: Boolean(completedSteps[entry.id]),
              };
            }),
          });
        }
      : null;

  const handleCloseActaSituaciones = () => {
    setActaSituaciones(null);
    requestAnimationFrame(() => {
      actaSituacionesTriggerRef.current?.focus();
      actaSituacionesTriggerRef.current = null;
    });
  };

  const handleConditionSelection = (path, value) => {
    setConditionSelections((previous) => ({ ...previous, [path]: value }));
  };

  const ejeActions = normalizePreventiveActions(selectedEje?.acciones_preventivas);
  const ejeImportantInfo = normalizeSimpleItems(selectedEje?.informacion_importante);
  const ejeGeneralCriteria = normalizeSimpleItems(selectedEje?.criterios_generales);
  const ejeConfidentiality = normalizeSimpleItems(selectedEje?.confidencialidad);
  const selectedSubeje911Info = isObject(selectedSubeje?.informacion_911) ? selectedSubeje.informacion_911 : null;
  const info911DataToReport = normalizeSimpleItems(selectedSubeje911Info?.datos_a_informar);
  const info911ArrivalGuidelines = normalizeSimpleItems(selectedSubeje911Info?.aspectos_importantes_cuando_llegue_policia);
  const searchIndex = useMemo(() => {
    const entries = [];
    ejes.forEach((eje) => {
      const ejeTitle = `Eje ${eje.numero}: ${eje.nombre}`;
      entries.push({
        id: `search-${eje.id}`,
        type: "eje",
        title: ejeTitle,
        subtitle: "Ir al eje",
        ejeId: eje.id,
        subejeId: eje.subejes?.[0]?.id ?? "",
        categoryKey: null,
        subcategoryKey: null,
      });

      (eje.subejes ?? []).forEach((subeje) => {
        const subejeTitle = buildNodeTitle(subeje);
        entries.push({
          id: `search-${eje.id}-${subeje.id}`,
          type: "subeje",
          title: subejeTitle,
          subtitle: ejeTitle,
          ejeId: eje.id,
          subejeId: subeje.id,
          categoryKey: null,
          subcategoryKey: null,
        });

        const categories = extractChildren(subeje);
        categories.forEach((category) => {
          const categoryTitle = buildCategoryTitle(category);
          entries.push({
            id: `search-${subeje.id}-${category.key}`,
            type: "categoria",
            title: categoryTitle,
            subtitle: `${ejeTitle} · ${subejeTitle}`,
            ejeId: eje.id,
            subejeId: subeje.id,
            categoryKey: category.key,
            subcategoryKey: null,
          });

          const subcategories = extractChildren(category.value);
          subcategories.forEach((subcategory) => {
            const subcategoryTitle = buildCategoryTitle(subcategory);
            entries.push({
              id: `search-${subeje.id}-${category.key}-${subcategory.key}`,
              type: "subcategoria",
              title: subcategoryTitle,
              subtitle: `${ejeTitle} · ${subejeTitle} · ${categoryTitle}`,
              ejeId: eje.id,
              subejeId: subeje.id,
              categoryKey: category.key,
              subcategoryKey: subcategory.key,
            });
          });
        });
      });
    });
    return entries;
  }, [ejes]);

  const preparedSearchIndex = useMemo(
    () =>
      prepareFlexibleSearchIndex(searchIndex, (entry) => ({
        primary: entry.title,
        secondary: entry.subtitle,
        keywords: buildSearchKeywords(
          entry.type,
          entry.title,
          entry.subtitle,
          entry.ejeId,
          entry.subejeId,
          entry.categoryKey,
          entry.subcategoryKey
        ),
      })),
    [searchIndex]
  );

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchFlexibleIndex(preparedSearchIndex, searchQuery, { limit: 80 });
  }, [preparedSearchIndex, searchQuery]);

  const visibleEjes = useMemo(() => {
    if (!searchQuery.trim()) return ejes;
    const ids = new Set(searchResults.map((result) => result.ejeId));
    return ejes.filter((eje) => ids.has(eje.id));
  }, [ejes, searchQuery, searchResults]);

  const titleMatches = useMemo(
    () => searchResults.filter((result) => result.type !== "eje").slice(0, 8),
    [searchResults]
  );

  const handleSearchSelection = (entry) => {
    const nextEje = ejes.find((item) => item.id === entry.ejeId);
    const resolvedSubejeId = entry.subejeId || nextEje?.subejes?.[0]?.id || "";

    setSelectedEjeId(entry.ejeId);
    setSelectedSubejeId(resolvedSubejeId);
    setConditionSelections({});

    if (entry.categoryKey) {
      setSelectedCategoryBySubeje((previous) => ({ ...previous, [resolvedSubejeId]: entry.categoryKey }));
    }

    if (entry.categoryKey && entry.subcategoryKey) {
      const subcategoryScope = `${resolvedSubejeId}::${entry.categoryKey}`;
      setSelectedSubcategoryByCategoryScope((previous) => ({ ...previous, [subcategoryScope]: entry.subcategoryKey }));
    }

    setSearchQuery("");
  };

  const scrollToId = (id) => {
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  };

  const handleChangeEje = () => {
    setSelectedEjeId("");
    setSelectedSubejeId("");
    setConditionSelections({});
    scrollToId("selector-de-eje");
  };

  // Al elegir un eje, se lleva la vista al banner del eje
  useEffect(() => {
    if (!selectedEjeId) return;
    scrollToId("protocolo-eje-banner");
  }, [selectedEjeId]);

  const ejeTheme = getEjeTheme(selectedEje?.numero);
  const nextStepEntry = allSteps.find((entry) => !completedSteps[entry.id]) ?? null;
  const nextStepLabel = nextStepEntry ? `Paso ${nextStepEntry.step.paso}` : "";
  const titleOptions = subejes.map((subeje) => ({ id: subeje.id, code: subeje.numero ?? "S/N", name: subeje.nombre }));
  const bannerTitle =
    showSubejeSelector && selectedSubeje ? `${selectedSubeje.numero ?? "S/N"} - ${selectedSubeje.nombre}` : selectedEje?.nombre ?? "";
  const pdfProps = {
    documentTitle: selectedSubejeTitle,
    filename: protocolPdfFilename,
    blocks: protocolPdfBlocks,
    ejeNumero: selectedEje?.numero ?? null,
    ejeNombre: selectedEje?.nombre ?? "",
    titulo: selectedSubeje ? `${selectedSubeje.numero ?? "General"}${selectedSubeje.nombre ? ` – ${selectedSubeje.nombre}` : ""}` : "",
  };
  const isProtocolCompleted = allSteps.length > 0 && completedCount === allSteps.length;

  return (
    <>

      <Header navItems={navItems} />

      <main id="protocolos-main" className="w-full bg-ds-navy-50 pb-12">
        <PageHeroBand
          breadcrumbs={[{ label: "Protocolos" }]}
          title="Protocolos"
          description="Seleccioná un eje para ver los pasos a seguir. Se completan de a uno, en orden, y cada uno habilita el siguiente."
        />

        <div className="mx-auto w-full max-w-[1440px] space-y-6 px-4 md:px-10 xl:px-20">
        <ProtocolIntroduction
          data={introduccion}
          collapsed={isIntroCollapsed}
          onToggleCollapsed={() => setIntroOverride({ ejeId: selectedEjeId, collapsed: !isIntroCollapsed })}
        />

        <div className="space-y-6">
          {!selectedEje ? (
            <EjeSelector
              totalEjes={ejes.length}
              ejes={visibleEjes}
              query={searchQuery}
              onQueryChange={setSearchQuery}
              matches={titleMatches}
              onSelectEje={handleSelectEje}
              onSelectMatch={handleSearchSelection}
            />
          ) : (
            <EjeThemeContext.Provider value={ejeTheme}>
            <StepFormContext.Provider value={handleOpenStepForm}>
            <StepCompleteContext.Provider value={(stepId) => handleCompleteStep(scopeKey, stepId)}>
              <div id="protocolo-eje-banner" ref={bannerRef} className="scroll-mt-[calc(var(--header-h)+16px)] space-y-6">
                <EjeBanner eje={selectedEje} title={bannerTitle} onChangeEje={handleChangeEje} />
                {showSubejeSelector ? (
                  <TitleSelector
                    options={titleOptions}
                    value={selectedSubeje?.id ?? ""}
                    onChange={handleSelectSubeje}
                    accentColor={ejeTheme.color}
                  />
                ) : null}
              </div>

              {!selectedSubeje ? (
                <div className="rounded-lg border-[1.5px] border-dashed border-ds-n-300 bg-white px-6 py-10 text-center" role="status">
                  <p className="text-lg font-bold leading-7 text-ds-navy-900">Debes seleccionar un título para ver los pasos del protocolo.</p>
                  <p className="mt-2 text-base leading-6 text-ds-n-700">Elegilo en el selector de arriba: los pasos se habilitan en orden.</p>
                </div>
              ) : (
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
                  <div className="min-w-0 space-y-6">
                    <RoadmapCompact
                      total={allSteps.length}
                      completed={completedCount}
                      percent={progressPercent}
                      color={ejeTheme.color}
                      onOpenActa={handleOpenActaSituaciones}
                      pdfProps={pdfProps}
                    />

                    {categoryOptions.length ? (
                      <div className="space-y-4 rounded-lg border border-ds-n-200 bg-white p-4 md:p-5">
                        <div>
                          <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Títulos</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {categoryOptions.map((category) => {
                              const isActive = activeCategory?.key === category.key;
                              return (
                                <button
                                  key={category.key}
                                  type="button"
                                  aria-pressed={isActive}
                                  onClick={() => {
                                    setSelectedCategoryBySubeje((previous) => ({ ...previous, [categoryScopeKey]: category.key }));
                                    setConditionSelections({});
                                  }}
                                  className={`min-h-10 rounded-md border-[1.5px] px-3 py-1.5 text-left text-sm font-bold focus-visible:shadow-ds-focus focus-visible:outline-none ${
                                    isActive
                                      ? "border-ds-navy-900 bg-ds-navy-900 text-white"
                                      : "border-ds-n-300 bg-white text-ds-navy-900 hover:border-ds-navy-900"
                                  }`}
                                >
                                  {buildCategoryTitle(category)}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {subcategoryOptions.length ? (
                          <div>
                            <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-n-700">Títulos relacionados</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {subcategoryOptions.map((subcategory) => {
                                const isActive = activeSubcategory?.key === subcategory.key;
                                return (
                                  <button
                                    key={`${subcategoryScopeKey}-${subcategory.key}`}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => {
                                      setSelectedSubcategoryByCategoryScope((previous) => ({
                                        ...previous,
                                        [subcategoryScopeKey]: subcategory.key,
                                      }));
                                      setConditionSelections({});
                                    }}
                                    className={`min-h-10 rounded-md border-[1.5px] px-3 py-1.5 text-left text-sm font-bold focus-visible:shadow-ds-focus focus-visible:outline-none ${
                                      isActive
                                        ? "border-ds-navy-900 bg-ds-navy-900 text-white"
                                        : "border-ds-n-300 bg-white text-ds-navy-900 hover:border-ds-navy-900"
                                    }`}
                                  >
                                    {buildCategoryTitle(subcategory)}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {selectedSubeje911Info ? (
                      <section className="space-y-4 rounded-lg border-[1.5px] border-l-[5px] border-ds-red-100 border-l-ds-red-600 bg-ds-red-50 p-5">
                        <h3 className="flex items-center gap-3 text-lg font-bold leading-6 text-ds-red-900">
                          <PhoneCall size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                          {selectedSubeje911Info.titulo ?? "Información para llamada al 911"}
                        </h3>

                        {info911DataToReport.length ? (
                          <div className="space-y-2">
                            <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-red-800">Datos a informar</p>
                            <ul className="list-none space-y-2">
                              {info911DataToReport.map((item, index) => (
                                <li key={`info911-datos-${index}`} className="flex gap-3 text-base leading-6 text-ds-n-900">
                                  <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ds-red-600" />
                                  <span className="min-w-0">{item?.descripcion ?? String(item)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}

                        {info911ArrivalGuidelines.length ? (
                          <div className="space-y-2">
                            <p className="text-xs font-bold uppercase leading-4 tracking-[0.08em] text-ds-red-800">Aspectos importantes al llegar la policía</p>
                            <ul className="list-none space-y-2">
                              {info911ArrivalGuidelines.map((item, index) => (
                                <li key={`info911-llegada-${index}`} className="flex gap-3 text-base leading-6 text-ds-n-900">
                                  <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ds-red-600" />
                                  <span className="min-w-0">{item?.descripcion ?? String(item)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </section>
                    ) : null}

                    {toArray(selectedSubeje?.recuadros).filter(isObject).map((recuadro, recuadroIndex) => (
                      <section
                        key={`recuadro-${recuadroIndex}`}
                        className="space-y-3 rounded-lg border border-l-[5px] border-ds-amber-400 bg-ds-amber-100 p-5"
                      >
                        <header>
                          <h3 className="text-lg font-bold leading-6 text-ds-navy-900">{recuadro.titulo}</h3>
                          {recuadro.subtitulo ? <p className="mt-1 text-base font-semibold leading-6 text-ds-amber-800">{recuadro.subtitulo}</p> : null}
                        </header>
                        {toArray(recuadro.grupos).map((grupo, grupoIndex) => (
                          <ul
                            key={`recuadro-${recuadroIndex}-grupo-${grupoIndex}`}
                            className="list-disc space-y-1.5 rounded-md bg-white py-3 pl-8 pr-4 text-base leading-6 text-ds-n-900"
                          >
                            {toArray(grupo).map((item, itemIndex) => (
                              <li key={`recuadro-${recuadroIndex}-${grupoIndex}-${itemIndex}`}>{item}</li>
                            ))}
                          </ul>
                        ))}
                      </section>
                    ))}

                    <PreventiveActionsPanel title="Información importante del eje" items={ejeImportantInfo} theme="rose" defaultOpen />

                    <PreventiveActionsPanel
                      title="Acciones preventivas del eje"
                      icon="actividades"
                      intro={ejeActions?.intro}
                      items={ejeActions?.items}
                    />

                    <PreventiveActionsPanel title="Criterios generales" items={ejeGeneralCriteria} theme="sky" />

                    <PreventiveActionsPanel
                      title="Confidencialidad (lineamientos clave)"
                      items={ejeConfidentiality}
                      theme="rose"
                    />

                    {protocolNode ? (
                      <ProtocolNode
                        node={protocolNode}
                        title={activeCategory ? protocolTitle : null}
                        isRoot
                        path={`${scopeKey}/root`}
                        stepIdsByGroup={stepIdsByGroup}
                        stepOrderById={stepOrderById}
                        completedSteps={completedSteps}
                        onToggleStep={handleToggleStep}
                        conditionSelections={conditionSelections}
                        onConditionSelection={handleConditionSelection}
                      />
                    ) : null}

                    {isProtocolCompleted ? (
                      <section
                        aria-labelledby="protocolo-completado-titulo"
                        className="rounded-lg border-[1.5px] border-ds-green-600 bg-ds-green-100 p-5 md:p-6"
                      >
                        <h3 id="protocolo-completado-titulo" className="flex items-center gap-3 text-lg font-bold leading-6 text-ds-green-800">
                          <ShieldCheck size={28} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                          Protocolo completado
                        </h3>
                        <p className="mt-3 text-base font-bold leading-6 text-ds-n-900">
                          Completaste los {allSteps.length} pasos de este título.
                        </p>
                        <p className="mt-2 text-base leading-6 text-ds-n-900">
                          Recordá que cada activación debe quedar debidamente registrada en el sistema de Gestión Educativa Integral (GEI) dentro de un plazo máximo de{" "}
                          <mark className="rounded-[3px] bg-ds-amber-100 px-[3px] font-bold text-ds-navy-900">48 horas hábiles.</mark>
                        </p>
                        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                          <ProtocolStepsPdfActions {...pdfProps} variant="download" />
                        </div>
                      </section>
                    ) : null}
                  </div>

                  <aside className="hidden lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:block">
                    <RoadmapCard
                      total={allSteps.length}
                      completed={completedCount}
                      percent={progressPercent}
                      nextLabel={nextStepLabel}
                      color={ejeTheme.color}
                      onOpenActa={handleOpenActaSituaciones}
                      pdfProps={pdfProps}
                    />
                  </aside>
                </div>
              )}

              {actaSituaciones ? (
                <ActaSituacionesFormModal precarga={actaSituaciones} onClose={handleCloseActaSituaciones} />
              ) : null}

              {stepForm?.formulario === "acta" && actaAnexo ? (
                <ActaFormModal
                  anexo={actaAnexo}
                  open
                  onClose={handleCloseStepForm}
                  step={{
                    label: stepForm.label,
                    done: Boolean(completedByScope[stepForm.scopeKey]?.[stepForm.stepId]),
                    onComplete: () => handleCompleteStep(stepForm.scopeKey, stepForm.stepId),
                  }}
                />
              ) : null}
              {stepForm?.formulario === "paradero" && getParaderoVariante(stepForm.archivo) ? (
                <ParaderoFormModal
                  variante={getParaderoVariante(stepForm.archivo)}
                  open
                  onClose={handleCloseStepForm}
                  step={{
                    label: stepForm.label,
                    done: Boolean(completedByScope[stepForm.scopeKey]?.[stepForm.stepId]),
                    onComplete: () => handleCompleteStep(stepForm.scopeKey, stepForm.stepId),
                  }}
                />
              ) : null}
            </StepCompleteContext.Provider>
            </StepFormContext.Provider>
            </EjeThemeContext.Provider>
          )}
        </div>
        </div>
        <FloatingEmergencyFab/>
      </main>
    </>
  );
}

export default function ProtocolosPage() {
  return (
    <Suspense fallback={null}>
      <ProtocolosPageContent />
    </Suspense>
  );
}
