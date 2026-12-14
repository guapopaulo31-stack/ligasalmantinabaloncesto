import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, matchInclude } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { MatchCard } from "@/components/MatchCard";

export const metadata = { title: "Resultados" };

const LAST = 10;

/** Resultados públicos: sólo los últimos 10 partidos jugados (oficiales). */
export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ fuerza?: string }> }) {
  const sp = await searchParams;
  const season = await getCurrentSeason();
  if (!season) return null;
  const categories = await getCategories();

  const where: Prisma.MatchWhereInput = {
    seasonId: season.id,
    validation: "VALIDATED",
    status: { in: ["FINISHED", "NO_SHOW"] },
  };
  if (sp.fuerza) where.categoryId = sp.fuerza;
  const matches = await prisma.match.findMany({ where, include: matchInclude, orderBy: { scheduledAt: "desc" }, take: LAST });

  return (
    <>
      <div className="page-head"><div className="container"><h1>Resultados</h1><p>{season.name} · Últimos {LAST} partidos jugados.</p></div></div>
      <div className="container section stack">
        <CategoryTabs categories={categories} current={sp.fuerza} basePath="/resultados" allLabel="Todas las fuerzas" />
        {matches.length === 0
          ? <div className="card empty">Todavía no hay resultados.</div>
          : <div className="grid grid-2">{matches.map((m) => <MatchCard key={m.id} m={m} href={`/partido/${m.id}`} />)}</div>}
      </div>
    </>
  );
}
