import Link from "next/link";
import { getCategories, getCurrentSeason, getSeasonTeams, getStandings } from "@/lib/league";
import { TeamLogo } from "@/components/TeamBadge";

export const metadata = { title: "Equipos" };

export default async function TeamsPage() {
  const season = await getCurrentSeason();
  if (!season) return null;
  const categories = await getCategories();
  const groups = await Promise.all(categories.map(async (c) => {
    const [teams, standings] = await Promise.all([getSeasonTeams(season.id, c.id), getStandings(season.id, c.id)]);
    return { c, teams, byId: new Map(standings.map((r) => [r.team.id, r])) };
  }));
  const total = (await getSeasonTeams(season.id)).length;
  return (
    <>
      <div className="page-head"><div className="container"><h1>Equipos</h1><p>{total} equipos en {categories.length} fuerzas · {season.name}</p></div></div>
      <div className="container section stack" style={{ gap: 28 }}>
        {groups.map(({ c, teams, byId }) => (
          <section key={c.id}>
            <div className="section-title"><h2>{c.name}</h2><Link href={`/posiciones?fuerza=${c.id}`}>Tabla de {c.name} →</Link></div>
            <div className="grid grid-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))" }}>
              {teams.map((t) => {
                const r = byId.get(t.id);
                return (
                  <Link key={t.id} href={`/equipos/${t.id}`} className="card team-tile">
                    <TeamLogo team={t} size={64} />
                    <b>{t.name}</b>
                    {r && <span className="badge accent">#{r.position} · {r.won}G - {r.lost}P</span>}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
