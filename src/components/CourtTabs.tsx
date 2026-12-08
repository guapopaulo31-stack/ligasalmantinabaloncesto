"use client";
import { useState, type ReactNode } from "react";

/** Pestañas de canchas: sólo se usan en celular; en escritorio se muestran todas las columnas. */
export function CourtTabs({ tabs, children }: { tabs: { label: string; num: string; count: number }[]; children: ReactNode }) {
  const [active, setActive] = useState(0);
  return (
    <div className="courts-wrap">
      <div className="court-tabs" role="tablist" aria-label="Canchas">
        {tabs.map((t, i) => (
          <button key={i} type="button" role="tab" aria-selected={active === i} className={active === i ? "active" : ""} onClick={() => setActive(i)}>
            <span className="court-num sm">{t.num}</span>
            <span className="lbl">{t.label}<span className="cnt">{t.count} {t.count === 1 ? "partido" : "partidos"}</span></span>
          </button>
        ))}
      </div>
      <div className="courts" data-active={active} style={{ ["--cols" as string]: Math.max(tabs.length, 1) }}>
        {children}
      </div>
    </div>
  );
}
