import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, matchInclude, toPublic } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { MonthCalendar } from "@/components/Calendar";
import { monthRange, parseMonth } from "@/lib/dates";

export const metadata = { title: "Calendario" };

/** Calendario público: sólo el calendario del mes con los partidos programados y su horario. */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; fuerza?: string }> }) {
  const sp = await searchParams;
  const season = await getCurrentSeason();
  if (!season) return null;
  const { year, month } = parseMonth(sp.m, new Date());
  const { start, end } = monthRange(year, month);
  const categories = await getCategories();

  const where: Prisma.MatchWhereInput = {
    seasonId: season.id,
    status: { in: ["SCHEDULED", "IN_PROGRESS"] },
    scheduledAt: { gte: start, lt: end },
  };
  if (sp.fuerza) where.categoryId = sp.fuerza;
  const matches = await prisma.match.findMany({ where, include: matchInclude, orderBy: { scheduledAt: "asc" } });
  const extra = sp.fuerza ? new URLSearchParams({ fuerza: sp.fuerza }).toString() : "";

  return (
    <>
      <div className="page-head"><div className="container"><h1>Calendario de encuentros</h1><p>{season.name}</p></div></div>
      <div className="container section stack">
        <CategoryTabs categories={categories} current={sp.fuerza} basePath="/calendario" params={{ m: sp.m }} allLabel="Todas las fuerzas" />
        <MonthCalendar year={year} month={month} matches={matches.map(toPublic)} baseHref="/calendario" extraQuery={extra} matchHref={(id) => `/partido/${id}`} />
      </div>
    </>
  );
}
