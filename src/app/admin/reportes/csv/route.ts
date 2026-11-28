import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSeasonOrCurrent, pickCategory } from "@/lib/league";
import { seasonReport, toCsv } from "@/lib/reports";
import { fmtDateTime } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new NextResponse("No autorizado", { status: 401 });
  const tipo = req.nextUrl.searchParams.get("tipo") ?? "posiciones";
  const season = await getSeasonOrCurrent(req.nextUrl.searchParams.get("temporada") ?? undefined);
  if (!season) return new NextResponse("Sin temporada", { status: 404 });
  const cat = await pickCategory(req.nextUrl.searchParams.get("fuerza"));
  if (!cat) return new NextResponse("Sin fuerza", { status: 404 });
  const r = await seasonReport(season.id, cat.id);
  let rows: (string | number | null)[][] = [];

  if (tipo === "posiciones") {
    rows = [["Pos", "Equipo", "PJ", "PG", "PE", "PP", "Inasistencias", "A favor", "En contra", "Diferencia", "Puntos"],
      ...r.standings.map((x) => [x.position, x.team.name, x.played, x.won, x.drawn, x.lost, x.absences, x.pointsFor, x.pointsAgainst, x.diff, x.points])];
  } else if (tipo === "resultados") {
    rows = [["Jornada", "Fecha", "Local", "Puntos local", "Puntos visitante", "Visitante", "Estado", "Ausente", "Árbitro", "Observaciones"],
      ...r.results.map((m) => [m.round?.number ?? "", fmtDateTime(m.scheduledAt), m.homeTeam.name, m.homeScore, m.awayScore, m.awayTeam.name, STATUS_LABEL[m.status] ?? m.status,
        m.status === "NO_SHOW" ? (m.attendance === "NONE" ? "Ambos" : m.absentTeam?.name ?? "") : "", m.referee?.name ?? "", m.notes ?? ""])];
  } else if (tipo === "inasistencias") {
    rows = [["Fecha", "Local", "Visitante", "Equipo ausente", "Observaciones"],
      ...r.absences.matches.map((m) => [fmtDateTime(m.scheduledAt), m.homeTeam.name, m.awayTeam.name, m.attendance === "NONE" ? "Ambos" : m.absentTeam?.name ?? "", m.notes ?? ""])];
  } else if (tipo === "calendario") {
    rows = [["Jornada", "Fecha", "Local", "Visitante", "Cancha", "Árbitro", "Estado"],
      ...r.upcoming.map((m) => [m.round?.number ?? "", fmtDateTime(m.scheduledAt), m.homeTeam.name, m.awayTeam.name, m.venue?.name ?? "", m.referee?.name ?? "", STATUS_LABEL[m.status] ?? m.status])];
  } else if (tipo === "equipos") {
    const teams = await prisma.team.findMany({ where: { seasons: { some: { seasonId: season.id, categoryId: cat.id } } }, include: { players: { orderBy: { number: "asc" } } }, orderBy: { name: "asc" } });
    rows = [["Equipo", "Entrenador", "Teléfono", "Correo", "Número", "Jugador", "Posición"]];
    for (const t of teams) {
      if (!t.players.length) rows.push([t.name, t.coachName, t.contactPhone, t.contactEmail, "", "", ""]);
      for (const p of t.players) rows.push([t.name, t.coachName, t.contactPhone, t.contactEmail, p.number, p.name, p.position]);
    }
  }
  const name = `${tipo}-${cat.name.replace(/\s+/g, "-").toLowerCase()}-${season.name.replace(/\s+/g, "-").toLowerCase()}.csv`;
  return new NextResponse(toCsv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` },
  });
}
