import { prisma } from "@/lib/db";
import { getCategories, getLeague, getSeasonTeams } from "@/lib/league";

export async function matchFormData(seasonId: string) {
  const league = await getLeague();
  const [seasons, teams, rounds, venues, referees] = await Promise.all([
    prisma.season.findMany({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } }),
    getSeasonTeams(seasonId),
    prisma.round.findMany({ where: { seasonId }, orderBy: { number: "asc" } }),
    prisma.venue.findMany({ where: { leagueId: league.id }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: "REFEREE", active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const [categories, entries] = await Promise.all([getCategories(), prisma.seasonTeam.findMany({ where: { seasonId } })]);
  const teamCats: Record<string, string[]> = {};
  for (const e of entries) (teamCats[e.teamId] ??= []).push(e.categoryId);
  return { seasons, teams, rounds, venues, referees, categories, teamCats };
}
