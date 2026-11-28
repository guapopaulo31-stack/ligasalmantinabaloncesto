import { prisma } from "@/lib/db";
import { getLeague, getSeasonOrCurrent, getSportOfLeague } from "@/lib/league";
import { seasonReport } from "@/lib/reports";
import { getCategories, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader } from "@/components/AdminUI";
import { PrintButton } from "@/components/ClientBits";
import { StandingsTable } from "@/components/StandingsTable";
import { fmtDateTime, fmtLongDate, fmtStamp } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/constants";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ temporada?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const [league, sport] = await Promise.all([getLeague(), getSportOfLeague()]);
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return null;
  const seasons = await prisma.season.findMany({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } });
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  if (!cat) return <div className="card">Crea al menos una fuerza en Temporadas y jornadas.</div>;
  const r = await seasonReport(season.id, cat.id);
  const csv = (t: string) => `/admin/reportes/csv?tipo=${t}&temporada=${season.id}&fuerza=${cat.id}`;

  return (
    <>
      <PageHeader title="Reportes de la competencia" subtitle={`${league.name} · ${cat.name} · ${season.name}`} actions={<PrintButton />} />
      <div className="no-print"><CategoryTabs categories={categories} current={cat.id} basePath="/admin/reportes" params={{ temporada: sp.temporada }} /></div>
      <div className="card no-print stack">
        <form method="get" className="filters">
          <div className="field"><label>Temporada</label><input type="hidden" name="fuerza" value={sp.fuerza ?? ""} /><select name="temporada" defaultValue={season.id}>{seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="actions"><button className="btn dark">Generar</button></div>
        </form>
        <div className="row">
          <span className="label-text">Descargar Excel (CSV):</span>
          <a className="btn ghost sm" href={csv("posiciones")}>Tabla de posiciones</a>
          <a className="btn ghost sm" href={csv("resultados")}>Resultados</a>
          <a className="btn ghost sm" href={csv("inasistencias")}>Inasistencias</a>
          <a className="btn ghost sm" href={csv("calendario")}>Partidos pendientes</a>
          <a className="btn ghost sm" href={csv("equipos")}>Equipos y jugadores</a>
        </div>
      </div>

      <div className="card">
        <h2>{league.name} — {cat.name} — {season.name}</h2>
        <p className="small muted">Reporte generado el {fmtStamp(new Date())}. Incluye sólo resultados validados.</p>
        <div className="grid grid-4" style={{ marginTop: 12 }}>
          <div><div className="label-text">Partidos oficiales</div><b style={{ fontSize: "1.4rem" }}>{r.summary.played}</b></div>
          <div><div className="label-text">Promedio {sport.scoreLabel.toLowerCase()}</div><b style={{ fontSize: "1.4rem" }}>{r.summary.avgPoints}</b></div>
          <div><div className="label-text">Inasistencias</div><b style={{ fontSize: "1.4rem" }}>{r.absences.matches.length}</b></div>
          <div><div className="label-text">Por jugar</div><b style={{ fontSize: "1.4rem" }}>{r.upcoming.length}</b></div>
        </div>
      </div>
      <div className="card flush"><div className="card-head"><h3>Tabla de posiciones</h3></div><StandingsTable rows={r.standings} sport={sport} /></div>
      <div className="card flush">
        <div className="card-head"><h3>Resultados oficiales ({r.results.length})</h3></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>J</th><th>Fecha</th><th>Local</th><th className="num">Marcador</th><th>Visitante</th><th>Estado</th><th>Árbitro</th></tr></thead>
            <tbody>
              {r.results.map((m) => (
                <tr key={m.id}>
                  <td>{m.round?.number ?? "—"}</td><td className="small nowrap">{fmtDateTime(m.scheduledAt)}</td>
                  <td>{m.homeTeam.name}</td><td className="num strong">{m.homeScore ?? "-"} - {m.awayScore ?? "-"}</td><td>{m.awayTeam.name}</td>
                  <td className="small">{STATUS_LABEL[m.status]}{m.status === "NO_SHOW" && ` (${m.attendance === "NONE" ? "ambos" : m.absentTeam?.name})`}</td>
                  <td className="small">{m.referee?.name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card flush">
        <div className="card-head"><h3>Inasistencias por equipo</h3></div>
        {r.absences.byTeam.length === 0 ? <div className="empty">Sin inasistencias.</div> : (
          <table className="table"><tbody>{r.absences.byTeam.map((a) => <tr key={a.team.id}><td>{a.team.name}</td><td className="num strong">{a.count}</td></tr>)}</tbody></table>
        )}
      </div>
      <p className="small muted center">{league.name} · {fmtLongDate(new Date())}</p>
    </>
  );
}
