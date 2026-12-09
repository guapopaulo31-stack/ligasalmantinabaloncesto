import type { ReactNode } from "react";

/**
 * Esconde la barra de filtros detrás de un botón. Por defecto está cerrada
 * y la página muestra todo; si ya hay filtros aplicados, se abre sola para
 * que se vea qué se está filtrando. Funciona sin JavaScript (<details>).
 */
export function FilterToggle({ active = 0, label = "Filtrar / Buscar", children }: { active?: number; label?: string; children: ReactNode }) {
  return (
    <details className="filter-toggle" open={active > 0}>
      <summary className="btn ghost">
        <span aria-hidden>🔍</span> {label}
        {active > 0 && <span className="filter-count">{active}</span>}
        <span className="chev" aria-hidden>▾</span>
      </summary>
      <div className="filter-panel">{children}</div>
    </details>
  );
}
