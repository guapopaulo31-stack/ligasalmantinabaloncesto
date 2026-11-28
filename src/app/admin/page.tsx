import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getSeasonTeams, getSportOfLeague, getStandings, matchInclude, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader, StatCard } from "@/components/AdminUI";
import { MatchCard } from "@/components/MatchCard";
import { TeamBadge } from "@/components/TeamBadge";
import { fmtDateTime } from "@/lib/dates";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ fuerza?: string }> }) {
  const sp = await searchParams;
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  const season = await getCurrentSeason();
  const sport = await getSportOfLeague();
  if (!season) return <div className="card">Crea una temporada en <Link href="/admin/temporadas">Temporadas</Link>.</div>;
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 86400000);
  const s = { seasonId: season.id };
  const [teams, played, pendingValidation, toRegister, nextDays, latest, upcoming, standings, absences] = await Promise.all([
    getSeasonTeams(season.id),
    prisma.match.count({ where: { ...s, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } } }),
    prisma.match.findMany({ where: { ...s, validation: "PENDING" }, include: matchInclude, orderBy: { scheduledAt: "asc" } }),
    prisma.match.count({ where: { ...s, status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { lt: now } } }),
    prisma.match.count({ where: { ...s, status: "SCHEDULED", scheduledAt: { gte: now, lt: week } } }),
    prisma.match.findMany({ where: { ...s, validation: { in: ["VALIDATED", "PENDING"] }, status: { in: ["FINISHED", "NO_SHOW"] } }, include: matchInclude, orderBy: [{ reportedAt: "desc" }, { scheduledAt: "desc" }], take: 4 }),
    prisma.match.findMany({ where: { ...s, status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { gte: now } }, include: matchInclude, orderBy: { scheduledAt: "asc" }, take: 5 }),
    cat ? getStandings(season.id, cat.id) : Promise.resolve([]),
    prisma.match.count({ where: { ...s, validation: "VALIDATED", status: "NO_SHOW" } }),
  ]);
  const scheduledTotal = await prisma.match.count({ where: { ...s, status: { in: ["SCHEDULED", "IN_PROGRESS"] } } });
  const leader = standings[0];
  const maxPlayed = Math.max(1, ...standings.map((r) => r.played));

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`${season.name} · ${sport.name}`}
        actions={<><Link className="btn" href="/admin/partidos/nuevo">+ Programar partido</Link><Link className="btn dark" href="/admin/equipos/nuevo">+ Nuevo equipo</Link></>} />

      {pendingValidation.length > 0 && (
        <div className="alert warn row between">
          <span><b>{pendingValidation.length} resultado(s)</b> registrados por árbitros esperan tu validación para publicarse.</span>
          <Link className="btn sm" href="/admin/resultados">Revisar ahora</Link>
        </div>
      )}

      <div className="grid grid-4">
        <StatCard dark label="Equipos registrados" value={teams.length} hint={`${await prisma.player.count({ where: { team: { seasons: { some: s } } } })} jugadores`} />
        <StatCard label="Partidos disputados" value={played} hint={`${absences} por inasistencia`} />
        <StatCard label="Partidos pendientes" value={scheduledTotal} hint={`${toRegister} sin resultado (ya pasó la fecha)`} />
        <StatCard label="Próximos 7 días" value={nextDays} hint="Partidos programados" />
      </div>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card flush">
          <div className="card-head"><h3>Victorias y derrotas · {cat?.name}</h3><Link className="small accent" href={`/admin/estadisticas${cat ? `?fuerza=${cat.id}` : ""}`}>Estadísticas →</Link></div>
          <div className="card-body bar-chart">
            <div style={{ marginBottom: 6 }}><CategoryTabs categories={categories} current={cat?.id} basePath="/admin" /></div>
            {standings.map((r) => (
              <div className="b" key={r.team.id}>
                <TeamBadge team={r.team} size={22} short />
                <div className="track" style={{ display: "flex" }}>
                  <div className="fill" style={{ width: `${(r.won / maxPlayed) * 100}%`, borderRadius: 0, background: "var(--ok)" }} />
                  <div className="fill bad" style={{ width: `${(r.lost / maxPlayed) * 100}%`, borderRadius: 0 }} />
                </div>
                <span className="small nowrap">{r.won}-{r.lost}</span>
              </div>
            ))}
            {leader && <p className="small muted" style={{ marginTop: 8 }}>Líder de {cat?.name}: <b>{leader.team.name}</b> con {leader.points} puntos.</p>}
          </div>
        </div>

        <div className="card flush">
          <div className="card-head"><h3>Próximos encuentros</h3><Link className="small accent" href="/admin/calendario">Calendario →</Link></div>
          {upcoming.length === 0 ? <div className="empty">Sin partidos próximos.</div> : (
            <table className="table">
              <tbody>
                {upcoming.map((m) => (
                  <tr key={m.id}>
                    <td className="nowrap small"><Link href={`/admin/partidos/${m.id}`}>{fmtDateTime(m.scheduledAt)}</Link></td>
                    <td><span className="badge cat">{m.category.name}</span><div style={{ marginTop: 4 }}><TeamBadge team={m.homeTeam} size={22} short /> <span className="muted small">vs</span> <TeamBadge team={m.awayTeam} size={22} short /></div></td>
                    <td className="small muted">{m.referee?.name ?? <span style={{ color: "var(--bad)" }}>Sin árbitro</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <section>
        <div className="section-title"><h2>Últimos resultados registrados</h2><Link href="/admin/resultados?tab=todos">Ver todos →</Link></div>
        {latest.length === 0 ? <div className="card empty">Aún no hay resultados.</div> : (
          <div className="grid grid-2">{latest.map((m) => <MatchCard key={m.id} m={m} mode="admin" href={`/admin/partidos/${m.id}`} />)}</div>
        )}
      </section>
    </>
  );
}
