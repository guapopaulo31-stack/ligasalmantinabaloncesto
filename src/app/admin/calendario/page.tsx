import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getSeasonTeams, matchInclude } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader } from "@/components/AdminUI";
import { MonthCalendar } from "@/components/Calendar";
import { monthRange, parseMonth } from "@/lib/dates";

export default async function AdminCalendar({ searchParams }: { searchParams: Promise<{ m?: string; equipo?: string; arbitro?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const season = await getCurrentSeason();
  if (!season) return null;
  const { year, month } = parseMonth(sp.m, new Date());
  const { start, end } = monthRange(year, month);
  const [teams, referees] = await Promise.all([
    getSeasonTeams(season.id, sp.fuerza),
    prisma.user.findMany({ where: { role: "REFEREE" }, orderBy: { name: "asc" } }),
  ]);
  const matches = await prisma.match.findMany({
    where: {
      scheduledAt: { gte: start, lt: end },
      ...(sp.equipo ? { OR: [{ homeTeamId: sp.equipo }, { awayTeamId: sp.equipo }] } : {}),
      ...(sp.arbitro ? { refereeId: sp.arbitro } : {}),
      ...(sp.fuerza ? { categoryId: sp.fuerza } : {}),
    },
    include: matchInclude, orderBy: { scheduledAt: "asc" },
  });
  const extra = new URLSearchParams({ ...(sp.equipo ? { equipo: sp.equipo } : {}), ...(sp.arbitro ? { arbitro: sp.arbitro } : {}), ...(sp.fuerza ? { fuerza: sp.fuerza } : {}) }).toString();
  return (
    <>
      <PageHeader title="Calendario" subtitle="Todos los partidos del mes. Haz clic en un partido para gestionarlo." actions={<Link className="btn" href="/admin/partidos/nuevo">+ Programar partido</Link>} />
      <CategoryTabs categories={await getCategories()} current={sp.fuerza} basePath="/admin/calendario" params={{ m: sp.m }} allLabel="Todas las fuerzas" />
      <form className="filters card" method="get">
        {sp.fuerza && <input type="hidden" name="fuerza" value={sp.fuerza} />}
        {sp.m && <input type="hidden" name="m" value={sp.m} />}
        <div className="field"><label>Equipo</label><select name="equipo" defaultValue={sp.equipo ?? ""}><option value="">Todos</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div className="field"><label>Árbitro</label><select name="arbitro" defaultValue={sp.arbitro ?? ""}><option value="">Todos</option>{referees.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div className="actions"><button className="btn dark">Filtrar</button><Link className="btn ghost" href="/admin/calendario">Limpiar</Link></div>
      </form>
      <MonthCalendar year={year} month={month} matches={matches} baseHref="/admin/calendario" extraQuery={extra} matchHref={(id) => `/admin/partidos/${id}`} />
    </>
  );
}
