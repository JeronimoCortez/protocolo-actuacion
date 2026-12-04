"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const MOBILE_QUERY = "(max-width: 767px)";
const DESKTOP_QUERY = "(min-width: 1280px)";
// Línea de activación del scrollspy: 200px desde arriba (140px en mobile), nunca por encima de donde
// aterriza un título al navegar (header + 80px de scroll-margin), para que la sección elegida quede activa.
const SPY_OFFSET = { desktop: 200, mobile: 140 };
const HEADING_LANDING = 84;

const ReadingContext = createContext(null);

function readHeaderHeight() {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h"));
  return Number.isFinite(value) ? value : 0;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Scroll al título (respeta scroll-margin y reduced-motion), actualiza el hash sin recargar y deja
// el foco en el título para que el lector de pantalla y el Tab sigan desde ahí.
export function scrollToHeading(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
}

// Un solo listener (scroll pasivo + rAF) calcula la sección activa y el % de lectura.
// Sección activa = la última cuyo título cruzó la línea; % = scrollY / (fin del artículo − alto de ventana).
export function useScrollSpy(ids, { articleId, offset = SPY_OFFSET } = {}) {
  const [activeId, setActiveId] = useState(ids[0] ?? null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const mobileMedia = window.matchMedia(MOBILE_QUERY);
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = Math.max(mobileMedia.matches ? offset.mobile : offset.desktop, readHeaderHeight() + HEADING_LANDING);
      const article = document.getElementById(articleId);
      const end = article ? article.getBoundingClientRect().bottom + window.scrollY - window.innerHeight : 0;
      const nextProgress = end <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((window.scrollY / end) * 100)));

      let current = ids[0] ?? null;
      for (const id of ids) {
        const element = document.getElementById(id);
        if (!element) continue;
        const top = element.getBoundingClientRect().top;
        // Al final del artículo, las últimas secciones cortas nunca llegan a la línea: alcanza con que se vean.
        if (top <= line || (nextProgress >= 100 && top < window.innerHeight)) current = id;
        else break;
      }

      setActiveId(current);
      setProgress(nextProgress);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("hashchange", schedule);
    window.addEventListener("load", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      window.removeEventListener("load", schedule);
    };
  }, [ids, articleId, offset]);

  return { activeId, progress };
}

// La barra compacta aparece cuando la banda del título termina de pasar bajo el header sticky.
function useBandHidden(bandId) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const band = document.getElementById(bandId);
    if (!band) return undefined;
    const desktopMedia = window.matchMedia(DESKTOP_QUERY);
    let observer = null;

    const observe = () => {
      observer?.disconnect();
      const headerHeight = readHeaderHeight();
      observer = new IntersectionObserver(
        ([entry]) => setHidden(!entry.isIntersecting && entry.boundingClientRect.top < headerHeight),
        { rootMargin: `-${headerHeight}px 0px 0px 0px` }
      );
      observer.observe(band);
    };

    observe();
    desktopMedia.addEventListener("change", observe);
    return () => {
      observer?.disconnect();
      desktopMedia.removeEventListener("change", observe);
    };
  }, [bandId]);

  return hidden;
}

export function ReadingProvider({ headingIds, articleId, bandId, children }) {
  const { activeId, progress } = useScrollSpy(headingIds, { articleId });
  const compactVisible = useBandHidden(bandId);
  const [indexSheetOpen, setIndexSheetOpen] = useState(false);
  const closeIndexSheet = useCallback(() => setIndexSheetOpen(false), []);

  const value = useMemo(
    () => ({ activeId, progress, compactVisible, indexSheetOpen, setIndexSheetOpen, closeIndexSheet }),
    [activeId, progress, compactVisible, indexSheetOpen, closeIndexSheet]
  );

  return <ReadingContext.Provider value={value}>{children}</ReadingContext.Provider>;
}

export function useReading() {
  const context = useContext(ReadingContext);
  if (!context) throw new Error("useReading debe usarse dentro de <ReadingProvider>");
  return context;
}
