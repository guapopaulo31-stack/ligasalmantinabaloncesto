import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getSeasonOrCurrent, getSeasonTeams, matchInclude } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { FilterToggle } from "@/components/FilterToggle";
import { MatchCard } from "@/components/MatchCard";
import { fromLocalInput } from "@/lib/dates";

export const metadata = { title: "Resultados" };

type SP = { fuerza?: string; jornada?: string; equipo?: string; desde?: string; hasta?: string; tipo?: string; temporada?: string };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return null;
  const [rounds, teams, categories] = await Promise.all([
    prisma.round.findMany({ where: { seasonId: season.id }, orderBy: { number: "asc" } }),
    getSeasonTeams(season.id, sp.fuerza),
    getCategories(),
  ]);

  const where: Prisma.MatchWhereInput = {
    seasonId: season.id,
    validation: "VALIDATED",
    status: sp.tipo === "inasistencias" ? "NO_SHOW" : { in: ["FINISHED", "NO_SHOW"] },
  };
  if (sp.fuerza) where.categoryId = sp.fuerza;
  if (sp.jornada) where.roundId = sp.jornada;
  if (sp.equipo) where.OR = [{ homeTeamId: sp.equipo }, { awayTeamId: sp.equipo }];
  const from = sp.desde ? fromLocalInput(sp.desde) : null;
  const to = sp.hasta ? fromLocalInput(sp.hasta) : null;
  if (from || to) where.scheduledAt = { ...(from ? { gte: from } : {}), ...(to ? { lt: new Date(to.getTime() + 86400000) } : {}) };

  const matches = await prisma.match.findMany({ where, include: matchInclude, orderBy: { scheduledAt: "desc" } });
  const groups = new Map<string, typeof matches>();
  for (const m of matches) {
    const k = m.round ? `Jornada ${m.round.number}${m.round.name ? ` · ${m.round.name}` : ""}` : "Sin jornada";
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }

  return (
    <>
      <div className="page-head"><div className="container"><h1>Resultados</h1><p>{season.name} · Sólo se muestran resultados oficiales.</p></div></div>
      <div className="container section stack">
        <CategoryTabs categories={categories} current={sp.fuerza} basePath="/resultados" params={sp} allLabel="Todas las fuerzas" />
        <FilterToggle active={[sp.jornada, sp.equipo, sp.desde, sp.hasta, sp.tipo].filter(Boolean).length}>
          <form className="filters card" method="get">
          {sp.fuerza && <input type="hidden" name="fuerza" value={sp.fuerza} />}
          <div className="field">
            <label htmlFor="jornada">Jornada</label>
            <select id="jornada" name="jornada" defaultValue={sp.jornada ?? ""}>
              <option value="">Todas</option>
              {rounds.map((r) => <option key={r.id} value={r.id}>Jornada {r.number}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="equipo">Equipo</label>
            <select id="equipo" name="equipo" defaultValue={sp.equipo ?? ""}>
              <option value="">Todos</option>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="desde">Desde</label><input id="desde" type="date" name="desde" defaultValue={sp.desde ?? ""} /></div>
          <div className="field"><label htmlFor="hasta">Hasta</label><input id="hasta" type="date" name="hasta" defaultValue={sp.hasta ?? ""} /></div>
          <div className="field">
            <label htmlFor="tipo">Mostrar</label>
            <select id="tipo" name="tipo" defaultValue={sp.tipo ?? ""}>
              <option value="">Todos los resultados</option>
              <option value="inasistencias">Sólo inasistencias</option>
            </select>
          </div>
          <div className="actions">
            <button className="btn dark">Filtrar</button>
            <Link className="btn ghost" href={sp.fuerza ? `/resultados?fuerza=${sp.fuerza}` : "/resultados"}>Limpiar</Link>
          </div>
        </form>
        </FilterToggle>
        {matches.length === 0 && <div className="card empty">No hay resultados con esos filtros.</div>}
        {[...groups.entries()].map(([k, list]) => (
          <section key={k}>
            <div className="section-title"><h2>{k}</h2></div>
            <div className="grid grid-2">{list.map((m) => <MatchCard key={m.id} m={m} href={`/partido/${m.id}`} />)}</div>
          </section>
        ))}
      </div>
    </>
  );
}
