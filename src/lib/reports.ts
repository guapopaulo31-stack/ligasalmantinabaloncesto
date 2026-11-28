import "server-only";
import { prisma } from "./db";
import { getStandings, matchInclude } from "./league";
import { matchWinner } from "./standings";

export async function absencesReport(seasonId: string, categoryId?: string | null) {
  const matches = await prisma.match.findMany({
    where: { seasonId, ...(categoryId ? { categoryId } : {}), validation: "VALIDATED", status: "NO_SHOW" },
    include: matchInclude, orderBy: { scheduledAt: "asc" },
  });
  const byTeam = new Map<string, { team: (typeof matches)[number]["homeTeam"]; count: number }>();
  const add = (t: (typeof matches)[number]["homeTeam"]) => byTeam.set(t.id, { team: t, count: (byTeam.get(t.id)?.count ?? 0) + 1 });
  for (const m of matches) {
    if (m.attendance === "NONE") { add(m.homeTeam); add(m.awayTeam); }
    else if (m.absentTeam) add(m.absentTeam);
    else add(m.attendance === "HOME_ABSENT" ? m.homeTeam : m.awayTeam);
  }
  return { matches, byTeam: [...byTeam.values()].sort((a, b) => b.count - a.count) };
}

export async function seasonReport(seasonId: string, categoryId: string) {
  const c = { categoryId };
  const [standings, results, absences, upcoming, pending] = await Promise.all([
    getStandings(seasonId, categoryId),
    prisma.match.findMany({ where: { seasonId, ...c, validation: "VALIDATED", status: { in: ["FINISHED", "NO_SHOW"] } }, include: matchInclude, orderBy: { scheduledAt: "asc" } }),
    absencesReport(seasonId, categoryId),
    prisma.match.findMany({ where: { seasonId, ...c, status: { in: ["SCHEDULED", "IN_PROGRESS"] } }, include: matchInclude, orderBy: { scheduledAt: "asc" } }),
    prisma.match.count({ where: { seasonId, ...c, validation: "PENDING" } }),
  ]);
  const totalPoints = results.reduce((s, m) => s + (m.status === "FINISHED" ? (m.homeScore ?? 0) + (m.awayScore ?? 0) : 0), 0);
  const finished = results.filter((m) => m.status === "FINISHED");
  const homeWins = finished.filter((m) => matchWinner(m) === m.homeTeamId).length;
  const biggest = [...finished].sort((a, b) => Math.abs((b.homeScore ?? 0) - (b.awayScore ?? 0)) - Math.abs((a.homeScore ?? 0) - (a.awayScore ?? 0)))[0];
  return {
    standings, results, absences, upcoming, pending,
    summary: {
      played: results.length,
      finished: finished.length,
      avgPoints: finished.length ? (totalPoints / finished.length).toFixed(1) : "0",
      homeWinPct: finished.length ? Math.round((homeWins / finished.length) * 100) : 0,
      biggest,
    },
  };
}

export function toCsv(rows: (string | number | null | undefined)[][]) {
  return "﻿" + rows.map((r) => r.map((c) => {
    const s = c == null ? "" : String(c);
    return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",")).join("\n");
}
