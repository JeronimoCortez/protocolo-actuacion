"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { EjeIcon } from "../brandIcons";
import { scrollToHeading, useReading } from "./ReadingContext";
import { useDocumentSearch } from "./SearchContext";

const ROW_FOCUS = "focus-visible:shadow-[inset_0_0_0_3px_var(--ds-blue-600)] focus-visible:outline-none";

// Mapa hijo → padre y lista de nodos expandibles (Partes y secciones con hijos)
function indexTreeMeta(tree) {
  const parents = new Map();
  const nodesById = new Map();
  const expandable = [];
  const walk = (nodes, parent) =>
    nodes.forEach((node) => {
      parents.set(node.id, parent);
      nodesById.set(node.id, node);
      if (node.children.length) expandable.push(node);
      walk(node.children, node);
    });
  walk(tree, null);
  return { parents, nodesById, expandable };
}

function ancestorsOf(id, parents) {
  const list = [];
  let current = parents.get(id);
  while (current) {
    list.unshift(current);
    current = parents.get(current.id);
  }
  return list;
}

// Estado de expansión: las Partes abiertas y las secciones cerradas, salvo la que contiene la sección activa.
// Lo que el usuario abre o cierra a mano pisa ese valor por defecto hasta que la lectura entra en otra sección.
function useIndexExpansion(tree, activeId, revealId, countsByHeading) {
  const { parents, nodesById, expandable } = useMemo(() => indexTreeMeta(tree), [tree]);
  const [overrides, setOverrides] = useState({});
  const activeAncestors = useMemo(() => ancestorsOf(activeId, parents), [activeId, parents]);
  // Sección (nivel 2) que contiene la posición de lectura, sea ella misma o una de sus subsecciones
  const activeSection = [...activeAncestors, nodesById.get(activeId)].find((node) => node?.level === 2)?.id ?? null;
  const previousSectionRef = useRef(activeSection);

  useEffect(() => {
    if (previousSectionRef.current === activeSection) return;
    previousSectionRef.current = activeSection;
    if (!activeSection) return;
    setOverrides((previous) => {
      if (!(activeSection in previous)) return previous;
      const next = { ...previous };
      delete next[activeSection];
      return next;
    });
  }, [activeSection]);

  // Al ir a una coincidencia, se abren la Parte y la sección que la contienen
  useEffect(() => {
    if (!revealId) return;
    const toOpen = [...ancestorsOf(revealId, parents), nodesById.get(revealId)].filter((node) => node?.children.length);
    if (!toOpen.length) return;
    setOverrides((previous) => ({ ...previous, ...Object.fromEntries(toOpen.map((node) => [node.id, true])) }));
  }, [revealId, parents, nodesById]);

  // Coincidencias por fila (cada título suma las de sus subtítulos); null sin búsqueda activa
  const searchCounts = useMemo(() => {
    if (!countsByHeading) return null;
    const totals = new Map();
    const sum = (node) => {
      const own = countsByHeading.get(node.id) ?? 0;
      const total = node.children.reduce((acc, child) => acc + sum(child), own);
      totals.set(node.id, total);
      return total;
    };
    tree.forEach(sum);
    return totals;
  }, [tree, countsByHeading]);

  const isExpanded = useCallback(
    (node) => {
      if (node.id in overrides) return overrides[node.id];
      if (node.level === 1) return true;
      return node.id === activeSection;
    },
    [overrides, activeSection]
  );

  const toggle = useCallback((node) => setOverrides((previous) => ({ ...previous, [node.id]: !isExpanded(node) })), [isExpanded]);

  const anyExpanded = expandable.some(isExpanded);
  const setAll = useCallback(
    (value) => setOverrides(Object.fromEntries(expandable.map((node) => [node.id, value]))),
    [expandable]
  );

  // Fila resaltada: la sección activa o, si está dentro de un grupo cerrado, su ancestro visible más cercano
  let visibleActiveId = activeId;
  for (const ancestor of activeAncestors) {
    if (!isExpanded(ancestor)) {
      visibleActiveId = ancestor.id;
      break;
    }
  }

  return { isExpanded, toggle, anyExpanded, setAll, visibleActiveId, searchCounts };
}

export function ReadingProgressBar({ progress, className = "" }) {
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold leading-5 text-ds-n-700">
          Progreso de lectura
        </span>
        <span className="text-base font-bold leading-5 text-ds-navy-900">{progress} %</span>
      </div>
      <div
        role="progressbar"
        aria-label="Progreso de lectura"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-2 h-1 overflow-hidden rounded-full bg-ds-n-200"
      >
        <div className="h-full rounded-full bg-ds-navy-900" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export const PART_TWO_LINK = { href: "/protocolos", label: "Parte II: Protocolos" };
export const BACK_TO_GENERAL_LINK = { href: "/marco-teorico", label: "Volver al Marco Teórico General", back: true };

// Enlace al pie del índice: "Parte II: Protocolos" (→) o, en páginas por eje, el regreso al general (←)
export function IndexFooterLink({ link = PART_TWO_LINK, className = "" }) {
  const Icon = link.back ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={link.href}
      className={`flex h-11 items-center gap-2 rounded-md border-[1.5px] border-ds-navy-900 bg-white px-4 text-[15px] font-bold text-ds-navy-900 transition-colors hover:bg-ds-navy-50 focus-visible:shadow-ds-focus focus-visible:outline-none motion-reduce:transition-none ${
        link.back ? "flex-row-reverse justify-end" : "justify-between"
      } ${className}`}
    >
      {link.label}
      <Icon size={22} strokeWidth={2} aria-hidden="true" className="shrink-0" />
    </Link>
  );
}

function rowStateClass(isActive) {
  return isActive
    ? "bg-ds-navy-100 before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-full before:bg-ds-navy-900"
    : "";
}

function IndexNode({ node, idPrefix, state, onNavigate }) {
  const { isExpanded, toggle, visibleActiveId, searchCounts } = state;
  const matchCount = searchCounts?.get(node.id) ?? 0;
  // Con búsqueda activa, las filas sin coincidencias se atenúan (n-600 mantiene AA sobre blanco)
  const isDimmed = Boolean(searchCounts) && node.level >= 2 && !matchCount;
  const isActive = visibleActiveId === node.id;
  const hasChildren = node.children.length > 0;
  const expanded = hasChildren && isExpanded(node);
  const groupId = `${idPrefix}-grupo-${node.id}`;

  if (node.href) {
    return (
      <li>
        <Link
          href={node.href}
          title={node.text}
          className={`flex min-h-9 items-center gap-2 rounded-md py-1.5 pl-14 pr-2 text-sm leading-5 text-ds-n-700 transition-colors hover:bg-ds-navy-50 hover:text-ds-navy-900 motion-reduce:transition-none ${ROW_FOCUS}`}
        >
          <EjeIcon numero={node.ejeNumero} className="h-5 w-5" />
          <span className="min-w-0 flex-1 truncate">{node.text}</span>
        </Link>
      </li>
    );
  }

  const toggleButton = hasChildren ? (
    <button
      type="button"
      onClick={() => toggle(node)}
      aria-expanded={expanded}
      aria-controls={groupId}
      aria-label={`${expanded ? "Contraer" : "Expandir"} ${node.text}`}
      className={`flex h-11 w-10 shrink-0 items-center justify-center rounded-md text-ds-n-700 hover:text-ds-navy-900 ${ROW_FOCUS}`}
    >
      {expanded ? (
        <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
      ) : (
        <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
      )}
    </button>
  ) : null;

  const textClass =
    node.level === 1
      ? "text-[15px] font-bold text-ds-navy-900"
      : `${node.level === 2 ? "text-[15px]" : "text-sm"} ${
          isActive ? "font-semibold text-ds-navy-900" : isDimmed ? "text-ds-n-600 hover:text-ds-navy-900" : "text-ds-n-700 hover:text-ds-navy-900"
        }`;
  const indentClass = node.level === 1 ? "pl-1" : node.level === 2 ? "pl-10" : "pl-[68px]";

  return (
    <li>
      <div data-index-id={node.id} className={`relative flex items-start rounded-md ${rowStateClass(isActive)}`}>
        {node.level === 1 ? <span className="pl-1">{toggleButton}</span> : null}
        <a
          href={`#${node.id}`}
          aria-current={isActive ? "location" : undefined}
          onClick={(event) => {
            event.preventDefault();
            onNavigate(node.id);
          }}
          className={`flex min-h-11 min-w-0 flex-1 items-center rounded-md py-2 pr-2 leading-5 transition-colors hover:bg-ds-navy-50 motion-reduce:transition-none ${
            isActive ? "hover:bg-transparent" : ""
          } ${node.level === 1 ? "" : indentClass} ${textClass} ${ROW_FOCUS}`}
        >
          <span className="min-w-0 flex-1">{node.text}</span>
          {matchCount && node.level >= 2 ? (
            <>
              <span
                aria-hidden="true"
                className="ml-2 flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-ds-amber-400 px-1.5 text-xs font-bold leading-none text-ds-navy-900"
              >
                {matchCount}
              </span>
              <span className="sr-only">, {matchCount} {matchCount === 1 ? "coincidencia" : "coincidencias"}</span>
            </>
          ) : null}
        </a>
        {node.level === 1 ? null : toggleButton}
      </div>
      {hasChildren ? (
        <ul id={groupId} hidden={!expanded} className="mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <IndexNode key={child.id} node={child} idPrefix={idPrefix} state={state} onNavigate={onNavigate} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

// Árbol del índice; lo usan el panel lateral (xl+) y la hoja inferior (mobile/tablet).
export function IndexTree({ tree, idPrefix, state, onNavigate }) {
  return (
    <ul className="space-y-0.5">
      {tree.map((node) => (
        <IndexNode key={node.id} node={node} idPrefix={idPrefix} state={state} onNavigate={onNavigate} />
      ))}
    </ul>
  );
}

export function useIndexTreeState(tree) {
  const { activeId } = useReading();
  const { revealHeadingId, results } = useDocumentSearch();
  return useIndexExpansion(tree, activeId, revealHeadingId, results?.countsByHeading ?? null);
}

export function ExpandAllButton({ state }) {
  return (
    <button
      type="button"
      onClick={() => state.setAll(!state.anyExpanded)}
      className="-my-3 flex h-11 items-center rounded-sm text-sm font-semibold text-ds-blue-600 underline underline-offset-2 hover:decoration-2 focus-visible:shadow-ds-focus focus-visible:outline-none"
    >
      {state.anyExpanded ? "Contraer todo" : "Expandir todo"}
    </button>
  );
}

// Panel lateral sticky (xl+): cabecera fija, árbol con scroll propio y el enlace de pie (Parte II o regreso).
export default function DocumentIndex({ tree, footerLink = PART_TWO_LINK }) {
  const { progress } = useReading();
  const state = useIndexTreeState(tree);
  const scrollRef = useRef(null);
  const [hasMore, setHasMore] = useState(false);

  const measure = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    setHasMore(container.scrollTop + container.clientHeight < container.scrollHeight - 1);
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return undefined;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    if (container.firstElementChild) observer.observe(container.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  // Mantiene visible la fila activa dentro del panel (equivale a scrollIntoView nearest, sin mover la página)
  useEffect(() => {
    const container = scrollRef.current;
    const row = container?.querySelector(`[data-index-id="${CSS.escape(state.visibleActiveId ?? "")}"]`);
    if (!container || !row) return;
    const box = container.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    if (rect.top < box.top) container.scrollTop -= box.top - rect.top + 8;
    else if (rect.bottom > box.bottom) container.scrollTop += rect.bottom - box.bottom + 8;
  }, [state.visibleActiveId]);

  return (
    <nav
      aria-label="Índice del documento"
      className="flex max-h-[calc(100vh-var(--header-h)-var(--mt-compact-h)-32px)] flex-col rounded-lg border border-ds-n-200 bg-white"
    >
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-bold uppercase leading-4 tracking-[0.1em] text-ds-n-700">Índice</h2>
          <ExpandAllButton state={state} />
        </div>
        <ReadingProgressBar progress={progress} className="mt-4" />
        <div className="mt-5 border-t border-ds-n-200" />
      </div>

      <div ref={scrollRef} onScroll={measure} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-2">
        <IndexTree tree={tree} idPrefix="indice" state={state} onNavigate={scrollToHeading} />
        {/* Degradé pegado al pie del área con scroll: indica que hay más filas debajo */}
        <div
          aria-hidden="true"
          className={`pointer-events-none sticky bottom-0 -mt-8 h-10 bg-gradient-to-t from-white to-transparent transition-opacity motion-reduce:transition-none ${
            hasMore ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      <div className="border-t border-ds-n-200 p-2">
        <IndexFooterLink link={footerLink} />
      </div>
    </nav>
  );
}
