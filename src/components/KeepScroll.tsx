"use client";
import { useEffect, useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Conserva la posición de la página cuando el usuario guarda un formulario,
 * aplica un filtro o cambia de pestaña y el resultado es la MISMA página.
 * Si la acción lleva a otra página distinta, se abre arriba como siempre.
 */
const KEY = "keep-scroll";
const MAX_AGE_MS = 15_000;

type Saved = { path: string; y: number; t: number };

function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, y: window.scrollY, t: Date.now() } satisfies Saved));
  } catch {}
}

function take(): Saved | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Saved;
    if (s.path !== location.pathname || Date.now() - s.t > MAX_AGE_MS) return null;
    return s;
  } catch {
    return null;
  }
}

function restore() {
  const s = take();
  if (!s) return;
  const go = () => window.scrollTo({ top: s.y, left: 0, behavior: "instant" as ScrollBehavior });
  go();
  // Por si el contenido termina de acomodarse un instante después
  requestAnimationFrame(go);
  setTimeout(go, 60);
  setTimeout(() => { go(); try { sessionStorage.removeItem(KEY); } catch {} }, 250);
}

export function KeepScroll() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    // Formularios (guardar, filtros, botones de acción)
    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return;
      save();
    };
    // Enlaces que se quedan en la misma página (pestañas de fuerza, etc.)
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin === location.origin && url.pathname === location.pathname && !url.hash) save();
    };
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  // Se ejecuta justo después de que Next.js pinta la nueva versión (y de su salto hacia arriba)
  useLayoutEffect(() => {
    restore();
  }, [pathname, search]);

  return null;
}
