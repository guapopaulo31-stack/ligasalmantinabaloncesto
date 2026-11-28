import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentSeason, getSportOfLeague, getStandings, matchInclude, toPublic } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { TeamLogo } from "@/components/TeamBadge";
import { MatchCard } from "@/components/MatchCard";

export default async function TeamPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ fuerza?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const team = await prisma.team.findUnique({ where: { id }, include: { players: { where: { active: true }, orderBy: { number: "asc" } } } });
  if (!team) notFound();
  const [season, sport] = await Promise.all([getCurrentSeason(), getSportOfLeague()]);
  const entries = season ? await prisma.seasonTeam.findMany({ where: { seasonId: season.id, teamId: id }, include: { category: true } }) : [];
  const cats = entries.map((e) => e.category).sort((a, b) => a.order - b.order);
  const cat = cats.find((c) => c.id === sp.fuerza) ?? cats[0];
  const teamFilter = { OR: [{ homeTeamId: id }, { awayTeamId: id }], ...(cat ? { categoryId: cat.id } : {}) };
  const [standings, history, upcoming] = await Promise.all([
    season && cat ? getStandings(season.id, cat.id) : Promise.resolve([]),
    prisma.match.findMany({ where: { ...teamFilter, seasonId: season?.id, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } }, include: matchInclude, orderBy: { scheduledAt: "desc" } }),
    prisma.match.findMany({ where: { ...teamFilter, seasonId: season?.id, status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { gte: new Date(Date.now() - 3 * 3600000) } }, include: matchInclude, orderBy: { scheduledAt: "asc" }, take: 6 }),
  ]);
  const row = standings.find((r) => r.team.id === id);
  const avgFor = row && row.played ? (row.pointsFor / row.played).toFixed(1) : "0";
  const avgAgainst = row && row.played ? (row.pointsAgainst / row.played).toFixed(1) : "0";

  return (
    <>
      <div className="page-head">
        <div className="container team-hero">
          <TeamLogo team={team} size={96} />
          <div>
            <div className="small" style={{ color: "var(--accent)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>{cats.map((c) => c.name).join(" · ") || "Sin fuerza"} · {season?.name}</div>
            <h1>{team.name}</h1>
            {team.coachName && <p>Entrenador: {team.coachName}</p>}
          </div>
        </div>
      </div>
      <div className="container section stack">
        {cats.length > 1 && <CategoryTabs categories={cats} current={cat?.id} basePath={`/equipos/${id}`} />}
        <div className="grid grid-4">
          <div className="card stat-card dark"><div className="label">Posición {cat ? `· ${cat.name}` : ""}</div><div className="value">{row ? `#${row.position}` : "—"}</div><div className="hint">{row?.points ?? 0} puntos</div></div>
          <div className="card stat-card"><div className="label">Victorias / Derrotas</div><div className="value">{row?.won ?? 0} - {row?.lost ?? 0}</div><div className="hint">{row?.played ?? 0} partidos jugados</div></div>
          <div className="card stat-card"><div className="label">Promedio {sport.scoreLabel.toLowerCase()}</div><div className="value">{avgFor}</div><div className="hint">En contra: {avgAgainst}</div></div>
          <div className="card stat-card"><div className="label">Inasistencias</div><div className="value">{row?.absences ?? 0}</div><div className="hint">Diferencia: {row ? (row.diff > 0 ? `+${row.diff}` : row.diff) : 0}</div></div>
        </div>

        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <section>
            <div className="section-title"><h2>Plantilla</h2><span className="muted small">{team.players.length} jugadores</span></div>
            <div className="card flush">
              {team.players.length === 0 ? <div className="empty">Sin jugadores registrados.</div> : (
                <table className="table">
                  <thead><tr><th className="num">#</th><th>Jugador</th><th>Posición</th></tr></thead>
                  <tbody>
                    {team.players.map((p) => (
                      <tr key={p.id}><td className="num strong" style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>{p.number}</td><td>{p.name}</td><td className="muted">{p.position ?? "—"}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
          <section className="stack">
            <div className="section-title"><h2>Próximos encuentros</h2></div>
            {upcoming.length === 0 ? <div className="card empty">Sin partidos programados.</div> :
              upcoming.map((m) => <MatchCard key={m.id} m={toPublic(m)} href={`/partido/${m.id}`} />)}
          </section>
        </div>

        <section>
          <div className="section-title"><h2>Historial de partidos</h2><Link href={`/resultados?equipo=${team.id}`}>Filtrar en resultados →</Link></div>
          {history.length === 0 ? <div className="card empty">Aún no hay resultados oficiales.</div> : (
            <div className="grid grid-2">{history.map((m) => <MatchCard key={m.id} m={m} href={`/partido/${m.id}`} />)}</div>
          )}
        </section>
      </div>
    </>
  );
}
