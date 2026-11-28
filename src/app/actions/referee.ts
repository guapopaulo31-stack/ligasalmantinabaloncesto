"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireReferee } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { bool, diff, fail, int, ok, optStr, str } from "@/lib/forms";
import { buildResult } from "@/lib/result";
import { getSportOfLeague } from "@/lib/league";

/** Sólo el árbitro asignado puede tocar su partido (regla de seguridad central). */
async function ownMatch(id: string) {
  const user = await requireReferee();
  const match = await prisma.match.findUnique({ where: { id }, include: { season: true, homeTeam: true, awayTeam: true } });
  if (!match || match.refereeId !== user.id) fail("/arbitro", "No tienes asignado ese partido.");
  return { user, match };
}

export async function startMatch(id: string) {
  const { user, match } = await ownMatch(id);
  if (match.status !== "SCHEDULED") fail(`/arbitro/partidos/${id}`, "El partido no está en estado Programado.");
  await prisma.match.update({ where: { id }, data: { status: "IN_PROGRESS" } });
  await audit({ userId: user.id, action: "STATUS", entity: "Match", entityId: id, summary: `${user.name} inició ${match.homeTeam.name} vs ${match.awayTeam.name}` });
  revalidatePath("/", "layout");
  ok(`/arbitro/partidos/${id}`, "Partido marcado como En juego.");
}

export async function reportMatch(id: string, fd: FormData) {
  const { user, match } = await ownMatch(id);
  const back = `/arbitro/partidos/${id}`;
  if (match.validation === "VALIDATED") fail(back, "Este resultado ya fue validado por el administrador y no puede modificarse.");
  if (match.status === "CANCELLED") fail(back, "El partido fue cancelado por la administración.");
  if (match.scheduledAt.getTime() - Date.now() > 60 * 60 * 1000) fail(back, "Todavía no puedes registrar este partido: se habilita una hora antes del inicio.");
  const sport = await getSportOfLeague();
  const r = buildResult(
    {
      situation: str(fd, "situation"),
      absentSide: optStr(fd, "absentSide"),
      homeScore: int(fd, "homeScore"),
      awayScore: int(fd, "awayScore"),
      confirmed: bool(fd, "confirmed"),
      notes: optStr(fd, "notes"),
    },
    match, sport, match.season.forfeitScore,
  );
  if ("error" in r) fail(back, r.error);
  const update = { ...r.data, validation: "PENDING", reportedById: user.id, reportedAt: new Date(), adminNotes: null };
  await prisma.match.update({ where: { id }, data: update });
  await audit({
    userId: user.id, action: "REPORT", entity: "Match", entityId: id,
    summary: `${user.name} registró ${match.homeTeam.name} ${r.data.homeScore ?? "-"} - ${r.data.awayScore ?? "-"} ${match.awayTeam.name}`,
    details: diff(match, r.data),
  });
  revalidatePath("/", "layout");
  ok("/arbitro", "Resultado enviado. El administrador lo revisará antes de publicarlo.");
}
