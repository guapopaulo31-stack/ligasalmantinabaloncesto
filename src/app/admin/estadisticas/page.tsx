import { prisma } from "@/lib/db";
import { getLeague, getSeasonOrCurrent, getSportOfLeague } from "@/lib/league";
import { seasonReport } from "@/lib/reports";
import { getCategories, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader, StatCard } from "@/components/AdminUI";
import { TeamBadge } from "@/components/TeamBadge";
import { StandingsTable } from "@/components/StandingsTable";
import { fmtDate } from "@/lib/dates";
import type { StandingRow } from "@/lib/standings";

function Bars({ rows, value, bad, suffix = "" }: { rows: StandingRow[]; value: (r: StandingRow) => number; bad?: boolean; suffix?: string }) {
  const max = Math.max(1, ...rows.map(value));
  return (
    <div className="bar-chart">
      {rows.map((r) => (
        <div className="b" key={r.team.id}>
          <TeamBadge team={r.team} size={22} short />
          <div className="track"><div className={`fill ${bad ? "bad" : ""}`} style={{ width: `${(value(r) / max) * 100}%` }} /></div>
          <span className="small strong">{value(r)}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ temporada?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const [league, sport] = await Promise.all([getLeague(), getSportOfLeague()]);
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return null;
  const seasons = await prisma.season.findMany({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } });
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  if (!cat) return <div className="card">Crea al menos una fuerza en Temporadas y jornadas.</div>;
  const r = await seasonReport(season.id, cat.id);
  const byWins = [...r.standings].sort((a, b) => b.won - a.won);
  const byLosses = [...r.standings].sort((a, b) => b.lost - a.lost);
  const avg = (x: StandingRow, k: "pointsFor" | "pointsAgainst") => (x.played - x.absences > 0 ? Math.round(x[k] / Math.max(1, x.played)) : 0);
  const offense = [...r.standings].sort((a, b) => avg(b, "pointsFor") - avg(a, "pointsFor"));
  const referees = await prisma.user.findMany({
    where: { role: "REFEREE" },
    include: { refereedMatches: { where: { seasonId: season.id, categoryId: cat.id }, select: { validation: true, status: true } } },
  });

  return (
    <>
      <PageHeader title="Estadísticas" subtitle={`${cat.name} · ${season.name}`} actions={
        <form method="get" className="row"><input type="hidden" name="fuerza" value={sp.fuerza ?? ""} /><select name="temporada" defaultValue={season.id} style={{ minWidth: 180 }}>{seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><button className="btn dark">Ver</button></form>
      } />
      <CategoryTabs categories={categories} current={cat.id} basePath="/admin/estadisticas" params={{ temporada: sp.temporada }} />
      <div className="grid grid-4">
        <StatCard dark label="Partidos oficiales" value={r.summary.played} hint={`${r.pending} pendientes de validar`} />
        <StatCard label={`Promedio de ${sport.scoreLabel.toLowerCase()} por partido`} value={r.summary.avgPoints} />
        <StatCard label="Victorias como local" value={`${r.summary.homeWinPct}%`} />
        <StatCard label="Inasistencias" value={r.absences.matches.length} hint={r.summary.biggest ? `Mayor diferencia: ${r.summary.biggest.homeTeam.shortName} ${r.summary.biggest.homeScore}-${r.summary.biggest.awayScore} ${r.summary.biggest.awayTeam.shortName}` : undefined} />
      </div>
      <div className="grid grid-2">
        <div className="card"><h3>Equipos con más victorias</h3><Bars rows={byWins} value={(x) => x.won} /></div>
        <div className="card"><h3>Equipos con más derrotas</h3><Bars rows={byLosses} value={(x) => x.lost} bad /></div>
        <div className="card"><h3>Mejor ofensiva (promedio a favor)</h3><Bars rows={offense} value={(x) => avg(x, "pointsFor")} /></div>
        <div className="card"><h3>Puntos en la tabla</h3><Bars rows={r.standings} value={(x) => x.points} /></div>
      </div>
      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card flush">
          <div className="card-head"><h3>Inasistencias</h3></div>
          {r.absences.matches.length === 0 ? <div className="empty">No hay inasistencias registradas.</div> : (
            <>
              <div className="card-body">
                {r.absences.byTeam.map((a) => <div key={a.team.id} className="row between" style={{ padding: "4px 0" }}><TeamBadge team={a.team} size={24} /><span className="badge NO_SHOW">{a.count} inasistencia(s)</span></div>)}
              </div>
              <table className="table">
                <thead><tr><th>Fecha</th><th>Partido</th><th>Ausente</th></tr></thead>
                <tbody>
                  {r.absences.matches.map((m) => (
                    <tr key={m.id}>
                      <td className="small nowrap">{fmtDate(m.scheduledAt)}</td>
                      <td className="small">{m.homeTeam.name} vs {m.awayTeam.name}</td>
                      <td className="small strong" style={{ color: "var(--bad)" }}>{m.attendance === "NONE" ? "Ambos" : m.absentTeam?.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
        <div className="card flush">
          <div className="card-head"><h3>Actividad de árbitros</h3></div>
          <table className="table">
            <thead><tr><th>Árbitro</th><th className="num">Asignados</th><th className="num">Registrados</th><th className="num">Validados</th></tr></thead>
            <tbody>
              {referees.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td className="num">{u.refereedMatches.length}</td>
                  <td className="num">{u.refereedMatches.filter((m) => m.validation !== "NONE").length}</td>
                  <td className="num">{u.refereedMatches.filter((m) => m.validation === "VALIDATED").length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card flush"><div className="card-head"><h3>Tabla general</h3></div><StandingsTable rows={r.standings} sport={sport} teamHref={(id) => `/admin/equipos/${id}`} /></div>
    </>
  );
}
