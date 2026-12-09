import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getSeasonTeams, matchInclude, toPublic } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { FilterToggle } from "@/components/FilterToggle";
import { CategoryBadge } from "@/components/CategoryTabs";
import { MonthCalendar } from "@/components/Calendar";
import { fmtDate, fmtTime, monthRange, parseMonth } from "@/lib/dates";
import { TeamBadge } from "@/components/TeamBadge";
import { StatusBadge } from "@/components/Badges";

export const metadata = { title: "Calendario" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; equipo?: string; jornada?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const season = await getCurrentSeason();
  if (!season) return null;
  const { year, month } = parseMonth(sp.m, new Date());
  const { start, end } = monthRange(year, month);
  const [teams, rounds, categories] = await Promise.all([
    getSeasonTeams(season.id, sp.fuerza),
    prisma.round.findMany({ where: { seasonId: season.id }, orderBy: { number: "asc" } }),
    getCategories(),
  ]);
  const filter: Prisma.MatchWhereInput = { seasonId: season.id };
  if (sp.equipo) filter.OR = [{ homeTeamId: sp.equipo }, { awayTeamId: sp.equipo }];
  if (sp.jornada) filter.roundId = sp.jornada;
  if (sp.fuerza) filter.categoryId = sp.fuerza;

  const [monthMatches, upcoming] = await Promise.all([
    prisma.match.findMany({ where: { ...filter, scheduledAt: { gte: start, lt: end } }, include: matchInclude, orderBy: { scheduledAt: "asc" } }),
    prisma.match.findMany({
      where: { ...filter, status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { gte: new Date(Date.now() - 3 * 3600000) } },
      include: matchInclude, orderBy: { scheduledAt: "asc" }, take: 30,
    }),
  ]);
  const extra = new URLSearchParams({ ...(sp.equipo ? { equipo: sp.equipo } : {}), ...(sp.jornada ? { jornada: sp.jornada } : {}), ...(sp.fuerza ? { fuerza: sp.fuerza } : {}) }).toString();

  return (
    <>
      <div className="page-head"><div className="container"><h1>Calendario de encuentros</h1><p>{season.name}</p></div></div>
      <div className="container section stack">
        <CategoryTabs categories={categories} current={sp.fuerza} basePath="/calendario" params={{ m: sp.m }} allLabel="Todas las fuerzas" />
        <FilterToggle active={[sp.equipo, sp.jornada].filter(Boolean).length}>
          <form className="filters card" method="get">
          {sp.fuerza && <input type="hidden" name="fuerza" value={sp.fuerza} />}
          {sp.m && <input type="hidden" name="m" value={sp.m} />}
          <div className="field">
            <label htmlFor="equipo">Equipo</label>
            <select id="equipo" name="equipo" defaultValue={sp.equipo ?? ""}>
              <option value="">Todos</option>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="jornada">Jornada</label>
            <select id="jornada" name="jornada" defaultValue={sp.jornada ?? ""}>
              <option value="">Todas</option>
              {rounds.map((r) => <option key={r.id} value={r.id}>Jornada {r.number}</option>)}
            </select>
          </div>
          <div className="actions"><button className="btn dark">Filtrar</button><Link href="/calendario" className="btn ghost">Limpiar</Link></div>
        </form>
        </FilterToggle>

        <section>
          <div className="section-title"><h2>Próximos partidos</h2></div>
          <div className="card flush">
            {upcoming.length === 0 ? <div className="empty">No hay partidos próximos.</div> : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Fecha</th><th>Hora</th><th>Fuerza</th><th>Local</th><th>Visitante</th><th>Cancha</th><th>Estado</th></tr></thead>
                  <tbody>
                    {upcoming.map((m) => (
                      <tr key={m.id}>
                        <td className="nowrap"><Link href={`/partido/${m.id}`}>{fmtDate(m.scheduledAt)}</Link></td>
                        <td className="nowrap strong">{fmtTime(m.scheduledAt)}</td>
                        <td className="nowrap"><CategoryBadge name={m.category.name} /> <span className="small muted">{m.round ? `J${m.round.number}` : ""}</span></td>
                        <td><TeamBadge team={m.homeTeam} size={24} href={`/equipos/${m.homeTeamId}`} /></td>
                        <td><TeamBadge team={m.awayTeam} size={24} href={`/equipos/${m.awayTeamId}`} /></td>
                        <td className="nowrap">{m.venue?.name ?? "Por definir"}</td>
                        <td><StatusBadge status={m.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="section-title"><h2>Vista mensual</h2></div>
          <MonthCalendar year={year} month={month} matches={monthMatches.map(toPublic)} baseHref="/calendario" extraQuery={extra} matchHref={(id) => `/partido/${id}`} />
        </section>
      </div>
    </>
  );
}
