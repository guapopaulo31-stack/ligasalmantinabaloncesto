"use client";
import { useState } from "react";

/** Selección de fuerza y equipos: sólo muestra los equipos inscritos en la fuerza elegida. */
export function MatchTeamPicker({ categories, teams, defaults }: {
  categories: { id: string; name: string }[];
  teams: { id: string; name: string; categoryIds: string[] }[];
  defaults: { categoryId?: string | null; homeTeamId?: string | null; awayTeamId?: string | null };
}) {
  const [cat, setCat] = useState(defaults.categoryId ?? categories[0]?.id ?? "");
  const [home, setHome] = useState(defaults.homeTeamId ?? "");
  const [away, setAway] = useState(defaults.awayTeamId ?? "");
  const list = teams.filter((t) => t.categoryIds.includes(cat));
  const change = (c: string) => {
    setCat(c);
    const ok = (id: string) => teams.find((t) => t.id === id)?.categoryIds.includes(c);
    if (!ok(home)) setHome("");
    if (!ok(away)) setAway("");
  };
  return (
    <>
      <div className="field">
        <label htmlFor="f-categoryId">Fuerza *</label>
        <select id="f-categoryId" name="categoryId" value={cat} onChange={(e) => change(e.target.value)} required>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <span className="help">{list.length} equipos inscritos en esta fuerza.</span>
      </div>
      <div className="field" />
      <div className="field">
        <label htmlFor="f-homeTeamId">Equipo local *</label>
        <select id="f-homeTeamId" name="homeTeamId" required value={home} onChange={(e) => setHome(e.target.value)}>
          <option value="" disabled>Selecciona…</option>
          {list.map((t) => <option key={t.id} value={t.id} disabled={t.id === away}>{t.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="f-awayTeamId">Equipo visitante *</label>
        <select id="f-awayTeamId" name="awayTeamId" required value={away} onChange={(e) => setAway(e.target.value)}>
          <option value="" disabled>Selecciona…</option>
          {list.map((t) => <option key={t.id} value={t.id} disabled={t.id === home}>{t.name}</option>)}
        </select>
      </div>
    </>
  );
}
