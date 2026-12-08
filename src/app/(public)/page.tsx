import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getLeague, getSeasonTeams, getSportOfLeague, getStandings, matchInclude, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { MatchCard } from "@/components/MatchCard";
import { StandingsTable } from "@/components/StandingsTable";
import { TeamLogo } from "@/components/TeamBadge";
import { CourtSchedule } from "@/components/CourtSchedule";
import { dayKey, fmtDate, fromLocalInput } from "@/lib/dates";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function HomePage({ searchParams }: { searchParams: Promise<{ fuerza?: string }> }) {
  const sp = await searchParams;
  const [league, season, sport] = await Promise.all([getLeague(), getCurrentSeason(), getSportOfLeague()]);
  if (!season) return <div className="container section">No hay temporada activa.</div>;
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  const now = new Date();
  const [upcomingAll, venues, latest, teams, standings, playedCount] = await Promise.all([
    prisma.match.findMany({
      where: { seasonId: season.id, scheduledAt: { gte: new Date(now.getTime() - 3 * 3600000) }, status: { in: ["SCHEDULED", "IN_PROGRESS"] } },
      include: { homeTeam: true, awayTeam: true, category: true }, orderBy: { scheduledAt: "asc" }, take: 200,
    }),
    prisma.venue.findMany({ where: { leagueId: league.id }, orderBy: { name: "asc" } }),
    prisma.match.findMany({
      where: { seasonId: season.id, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } },
      include: matchInclude, orderBy: { scheduledAt: "desc" }, take: 6,
    }),
    getSeasonTeams(season.id),
    cat ? getStandings(season.id, cat.id) : Promise.resolve([]),
    prisma.match.count({ where: { seasonId: season.id, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } } }),
  ]);

  // Próxima fecha de juego: desde el primer día con partidos y el día siguiente (sábado y domingo).
  const firstDay = upcomingAll[0] ? fromLocalInput(dayKey(upcomingAll[0].scheduledAt)) : null;
  const windowEnd = firstDay ? new Date(firstDay.getTime() + 2 * 86400000) : null;
  const upcoming = windowEnd ? upcomingAll.filter((m) => m.scheduledAt < windowEnd) : [];
  const upcomingDays = [...new Map(upcoming.map((m) => [dayKey(m.scheduledAt), m.scheduledAt])).values()];

  return (
    <>
      <section className="hero">
        <div className="container row" style={{ gap: 24, alignItems: "center", position: "relative", zIndex: 1 }}>
          <div className={`hero-logo ${league.logo ? "has-logo" : ""}`}>{league.logo ? <img src={league.logo} alt={league.name} /> : league.shortName.slice(0, 3)}</div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="kicker">{sport.name} · {season.name}</div>
            <h1>{league.name}</h1>
            {league.description && <p>{league.description}</p>}
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section">
          <div className="section-title">
            <div>
              <h2>Próximos partidos</h2>
              {upcomingDays.length > 0 && <div className="muted small" style={{ paddingLeft: 14, marginTop: 4 }}>{cap(upcomingDays.map((d) => fmtDate(d, { weekday: "long" })).join(" y "))} · agrupados por cancha</div>}
            </div>
            <Link href="/calendario">Ver calendario →</Link>
          </div>
          {upcoming.length ? (
            <CourtSchedule courts={venues} matches={upcoming} />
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
          <div className="section-title"><h2>Equipos participantes</h2><Link href="/equipos">Ver los {teams.length} equipos →</Link></div>
          <div className="teams-strip">
            {teams.map((t) => (
              <Link key={t.id} href={`/equipos/${t.id}`}>
                <TeamLogo team={t} size={56} />
                <span>{t.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-title"><h2>La temporada en números</h2></div>
          <div className="season-stats">
            <div className="card stat-card"><div className="label">Equipos</div><div className="value">{teams.length}</div></div>
            <div className="card stat-card"><div className="label">Fuerzas</div><div className="value">{categories.length}</div></div>
            <div className="card stat-card"><div className="label">Partidos jugados</div><div className="value">{playedCount}</div></div>
            <div className="card stat-card"><div className="label">Por jugar</div><div className="value">{upcomingAll.length}</div></div>
          </div>
        </section>
      </div>
      <style>{`@media (max-width: 900px){ .container > .grid[style]{ grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
    </>
  );
}
