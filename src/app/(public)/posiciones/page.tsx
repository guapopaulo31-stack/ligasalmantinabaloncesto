import { prisma } from "@/lib/db";
import { getCategories, getLeague, getSeasonOrCurrent, getSportOfLeague, getStandings, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { FilterToggle } from "@/components/FilterToggle";
import { StandingsTable } from "@/components/StandingsTable";

export const metadata = { title: "Tabla de posiciones" };

export default async function StandingsPage({ searchParams }: { searchParams: Promise<{ temporada?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const [league, sport] = await Promise.all([getLeague(), getSportOfLeague()]);
  const season = await getSeasonOrCurrent(sp.temporada);
  const seasons = await prisma.season.findMany({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } });
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  const rows = season && cat ? await getStandings(season.id, cat.id) : [];
  return (
    <>
      <div className="page-head"><div className="container"><h1>Tabla de posiciones</h1><p>{cat?.name} · {season?.name} · Se actualiza automáticamente con cada resultado validado.</p></div></div>
      <div className="container section stack">
        <CategoryTabs categories={categories} current={cat?.id} basePath="/posiciones" params={{ temporada: sp.temporada }} />
        <FilterToggle active={sp.temporada && sp.temporada !== season?.id ? 1 : 0} label="Cambiar temporada">
          <form className="filters card" method="get">
          {cat && <input type="hidden" name="fuerza" value={cat.id} />}
          <div className="field">
            <label htmlFor="temporada">Temporada</label>
            <select id="temporada" name="temporada" defaultValue={season?.id}>
              {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.isCurrent ? " (actual)" : ""}</option>)}
            </select>
          </div>
          <div className="actions"><button className="btn dark">Ver</button></div>
        </form>
        </FilterToggle>
        <div className="card flush"><StandingsTable rows={rows} sport={sport} /></div>
        {season && (
          <p className="small muted">
            Sistema de puntos: victoria {season.pointsWin} pts{sport.allowDraw ? ` · empate ${season.pointsDraw} pts` : ""} · derrota {season.pointsLoss} pt · no presentación {season.pointsForfeitLoss} pts.
            Desempate: puntos, diferencia, puntos a favor, victorias. PJ = jugados, PG = ganados, PP = perdidos, INA = inasistencias, {sport.labels.for} = a favor, {sport.labels.against} = en contra.
          </p>
        )}
      </div>
    </>
  );
}
