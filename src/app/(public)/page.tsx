import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getLeague, getSeasonTeams, getSportOfLeague, getStandings, matchInclude, pickCategory, toPublic } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { MatchCard } from "@/components/MatchCard";
import { StandingsTable } from "@/components/StandingsTable";
import { TeamLogo } from "@/components/TeamBadge";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ fuerza?: string }> }) {
  const sp = await searchParams;
  const [league, season, sport] = await Promise.all([getLeague(), getCurrentSeason(), getSportOfLeague()]);
  if (!season) return <div className="container section">No hay temporada activa.</div>;
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  const now = new Date();
  const [upcoming, latest, teams, standings, playedCount] = await Promise.all([
    prisma.match.findMany({
      where: { seasonId: season.id, scheduledAt: { gte: new Date(now.getTime() - 3 * 3600000) }, status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
      include: matchInclude, orderBy: { scheduledAt: "asc" }, take: 6,
    }),
    prisma.match.findMany({
      where: { seasonId: season.id, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } },
      include: matchInclude, orderBy: { scheduledAt: "desc" }, take: 6,
    }),
    getSeasonTeams(season.id),
    cat ? getStandings(season.id, cat.id) : Promise.resolve([]),
    prisma.match.count({ where: { seasonId: season.id, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } } }),
  ]);

  return (
    <>
      <section className="hero">
        <div className="container row" style={{ gap: 24, alignItems: "center", position: "relative", zIndex: 1 }}>
          <div className={`hero-logo ${league.logo ? "has-logo" : ""}`}>{league.logo ? <img src={league.logo} alt={league.name} /> : league.shortName.slice(0, 3)}</div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="kicker">{sport.name} · {season.name}</div>
            <h1>{league.name}</h1>
            {league.description && <p>{league.description}</p>}
            <div className="hero-stats">
              <div>{teams.length}<span>Equipos</span></div>
              <div>{categories.length}<span>Fuerzas</span></div>
              <div>{playedCount}<span>Partidos jugados</span></div>
              <div>{upcoming.length > 0 ? upcoming.length : 0}<span>Próximos</span></div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section">
          <div className="section-title"><h2>Próximos partidos</h2><Link href="/calendario">Ver calendario →</Link></div>
          {upcoming.length ? (
            <div className="grid grid-3">{upcoming.map((m) => <MatchCard key={m.id} m={toPublic(m)} href={`/partido/${m.id}`} />)}</div>
          ) : <div className="card empty">No hay partidos programados.</div>}
        </section>

        <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", alignItems: "start" }}>
          <section>
            <div className="section-title"><h2>Tabla de posiciones</h2><Link href={`/posiciones${cat ? `?fuerza=${cat.id}` : ""}`}>Tabla completa →</Link></div>
            <div style={{ marginBottom: 10 }}><CategoryTabs categories={categories} current={cat?.id} basePath="/" /></div>
            <div className="card flush"><StandingsTable rows={standings} sport={sport} compact /></div>
          </section>
          <section>
            <div className="section-title"><h2>Últimos resultados</h2><Link href="/resultados">Todos →</Link></div>
            {latest.length ? (
              <div className="stack" style={{ gap: 12 }}>{latest.slice(0, 4).map((m) => <MatchCard key={m.id} m={m} href={`/partido/${m.id}`} />)}</div>
            ) : <div className="card empty">Aún no hay resultados oficiales.</div>}
          </section>
        </div>

        <section className="section">
          <div className="section-title"><h2>Equipos participantes</h2><Link href="/equipos">Ver equipos →</Link></div>
          <div className="grid grid-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
            {teams.map((t) => (
              <Link key={t.id} href={`/equipos/${t.id}`} className="card team-tile">
                <TeamLogo team={t} size={64} />
                <b>{t.name}</b>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <style>{`@media (max-width: 900px){ .container > .grid[style]{ grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
    </>
  );
}
