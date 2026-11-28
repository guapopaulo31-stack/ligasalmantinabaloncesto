import "server-only";
import { cache } from "react";
import { prisma } from "./db";
import { computeStandings } from "./standings";
import { getSport } from "./sports";

export const matchInclude = {
  category: true,
  homeTeam: true,
  awayTeam: true,
  absentTeam: true,
  venue: true,
  round: true,
  referee: { select: { id: true, name: true } },
  reportedBy: { select: { id: true, name: true } },
  validatedBy: { select: { id: true, name: true } },
} as const;

export const getLeague = cache(async () => {
  const league = await prisma.league.findFirst({ orderBy: { createdAt: "asc" } });
  if (!league) throw new Error("No hay ninguna liga configurada. Ejecuta: npm run setup");
  return league;
});

export const getSportOfLeague = cache(async () => getSport((await getLeague()).sport));

export const getCurrentSeason = cache(async () => {
  const league = await getLeague();
  return (
    (await prisma.season.findFirst({ where: { leagueId: league.id, isCurrent: true } })) ??
    (await prisma.season.findFirst({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } }))
  );
});

export async function getSeasonOrCurrent(seasonId?: string) {
  if (seasonId) {
    const s = await prisma.season.findUnique({ where: { id: seasonId } });
    if (s) return s;
  }
  return getCurrentSeason();
}

export const getCategories = cache(async () => {
  const league = await getLeague();
  return prisma.category.findMany({ where: { leagueId: league.id }, orderBy: [{ order: "asc" }, { name: "asc" }] });
});

/** Fuerza seleccionada por parámetro (?fuerza=id) o la primera. */
export async function pickCategory(id?: string | null) {
  const cats = await getCategories();
  return cats.find((c) => c.id === id) ?? cats[0] ?? null;
}

/** Equipos inscritos en la temporada (opcionalmente sólo en una fuerza). Sin repetir. */
export async function getSeasonTeams(seasonId: string, categoryId?: string | null) {
  const rows = await prisma.seasonTeam.findMany({
    where: { seasonId, ...(categoryId ? { categoryId } : {}) },
    include: { team: true },
    orderBy: { team: { name: "asc" } },
  });
  const seen = new Map<string, (typeof rows)[number]["team"]>();
  for (const r of rows) seen.set(r.teamId, r.team);
  return [...seen.values()];
}

/** Fuerzas en las que juega cada equipo en la temporada */
export async function getTeamCategories(seasonId: string) {
  const rows = await prisma.seasonTeam.findMany({ where: { seasonId }, include: { category: true } });
  const map = new Map<string, { id: string; name: string; order: number }[]>();
  for (const r of rows) map.set(r.teamId, [...(map.get(r.teamId) ?? []), r.category].sort((a, b) => a.order - b.order));
  return map;
}

export async function getStandings(seasonId: string, categoryId: string) {
  const season = await prisma.season.findUniqueOrThrow({ where: { id: seasonId } });
  const [teams, matches] = await Promise.all([
    getSeasonTeams(seasonId, categoryId),
    prisma.match.findMany({ where: { seasonId, categoryId, validation: "VALIDATED" } }),
  ]);
  return computeStandings(teams, matches, {
    win: season.pointsWin,
    draw: season.pointsDraw,
    loss: season.pointsLoss,
    forfeitLoss: season.pointsForfeitLoss,
  });
}

/** Vista pública de un partido: oculta marcador e incidencias que aún no valida el administrador. */
export function toPublic<T extends { validation: string; status: string; homeScore: number | null; awayScore: number | null; attendance: string | null; absentTeamId: string | null; notes?: string | null; adminNotes?: string | null }>(m: T): T {
  if (m.validation === "VALIDATED") return { ...m, adminNotes: null };
  const awaiting = m.status === "FINISHED" || m.status === "NO_SHOW";
  return {
    ...m,
    status: awaiting ? "PENDING_REVIEW" : m.status,
    homeScore: null, awayScore: null, attendance: null, absentTeamId: null, notes: null, adminNotes: null,
  };
}
