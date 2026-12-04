"use client";

import { useEffect, useState } from "react";
import { ArrowUpToLine } from "lucide-react";

const SHOW_AFTER_PX = 400;

// Lleva el foco al inicio de la página con un tabindex temporal que se quita al perder el foco.
function focusPageStart() {
  const target = document.getElementById("main") ?? document.querySelector("main") ?? document.body;
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
}

export default function BackToTopButton({ hidden = false }) {
  const [isPastThreshold, setIsPastThreshold] = useState(false);

  // Listener pasivo, a lo sumo un cálculo por frame; solo cambia el estado al cruzar el umbral.
  useEffect(() => {
    let frameId = 0;
    const update = () => {
      frameId = 0;
      setIsPastThreshold(window.scrollY > SHOW_AFTER_PX);
    };
    const onScroll = () => {
      if (!frameId) frameId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  const isVisible = isPastThreshold && !hidden;

  const handleClick = () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    focusPageStart();
  };

  return (
    <button
      type="button"
      aria-label="Volver arriba"
      aria-hidden={isVisible ? undefined : true}
      tabIndex={isVisible ? undefined : -1}
      onClick={handleClick}
      className={`mr-1 flex h-12 w-12 items-center justify-center rounded-md border-2 border-ds-navy-900 bg-white text-ds-navy-900 transition-[opacity,visibility,background-color,box-shadow] duration-200 hover:bg-ds-navy-100 focus-visible:outline-none focus-visible:shadow-ds-focus motion-reduce:transition-none md:mr-0 ${
        isVisible ? "pointer-events-auto visible opacity-100" : "pointer-events-none invisible opacity-0"
      }`}
    >
      <ArrowUpToLine size={24} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
