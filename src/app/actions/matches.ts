"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { bool, diff, fail, int, ok, optStr, str } from "@/lib/forms";
import { fromLocalInput } from "@/lib/dates";
import { buildResult } from "@/lib/result";
import { getSportOfLeague } from "@/lib/league";
import { STATUS_LABEL } from "@/lib/constants";

async function matchFields(fd: FormData, back: string) {
  const homeTeamId = str(fd, "homeTeamId");
  const awayTeamId = str(fd, "awayTeamId");
  const seasonId = str(fd, "seasonId");
  const scheduledAt = fromLocalInput(str(fd, "scheduledAt"));
  if (!seasonId) fail(back, "Selecciona la temporada.");
  if (!homeTeamId || !awayTeamId) fail(back, "Selecciona los dos equipos.");
  if (homeTeamId === awayTeamId) fail(back, "Un equipo no puede jugar contra sí mismo.");
  if (!scheduledAt) fail(back, "Indica la fecha y hora del partido.");
  const categoryId = str(fd, "categoryId");
  if (!categoryId) fail(back, "Selecciona la fuerza.");
  const enrolled = await prisma.seasonTeam.findMany({ where: { seasonId, categoryId, teamId: { in: [homeTeamId, awayTeamId] } } });
  if (enrolled.length < 2) fail(back, "Los dos equipos deben estar inscritos en esa fuerza.");
  const refereeId = optStr(fd, "refereeId");
  if (refereeId) {
    const ref = await prisma.user.findUnique({ where: { id: refereeId } });
    if (!ref || !ref.active) fail(back, "El árbitro seleccionado no está disponible.");
  }
  return {
    seasonId, categoryId, homeTeamId, awayTeamId, scheduledAt,
    roundId: optStr(fd, "roundId"),
    venueId: optStr(fd, "venueId"),
    refereeId,
    adminNotes: optStr(fd, "adminNotes"),
  };
}

async function describe(matchId: string) {
  const m = await prisma.match.findUnique({ where: { id: matchId }, include: { homeTeam: true, awayTeam: true } });
  return m ? `${m.homeTeam.name} vs ${m.awayTeam.name}` : "Partido";
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function createMatch(fd: FormData) {
  const user = await requireAdmin();
  const back = "/admin/partidos/nuevo";
  const data = await matchFields(fd, back);
  const m = await prisma.match.create({ data });
  await audit({ userId: user.id, action: "CREATE", entity: "Match", entityId: m.id, summary: `Programó ${await describe(m.id)}`, details: data });
  refresh();
  if (bool(fd, "another")) ok(back, "Partido creado. Puedes programar otro.");
  ok(`/admin/partidos/${m.id}`, "Partido programado correctamente.");
}

export async function updateMatch(id: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `/admin/partidos/${id}`;
  const before = await prisma.match.findUnique({ where: { id } });
  if (!before) fail("/admin/partidos", "El partido no existe.");
  const data = await matchFields(fd, back);
  const rescheduled = before.scheduledAt.getTime() !== data.scheduledAt.getTime();
  const reopen = rescheduled && ["SUSPENDED", "CANCELLED"].includes(before.status);
  const update = { ...data, ...(reopen ? { status: "SCHEDULED", validation: "NONE" } : {}) };
  await prisma.match.update({ where: { id }, data: update });
  await audit({
    userId: user.id, action: "UPDATE", entity: "Match", entityId: id,
    summary: `${rescheduled ? "Reprogramó" : "Editó"} ${await describe(id)}`,
    details: diff(before, update),
  });
  refresh();
  ok(back, rescheduled ? "Partido reprogramado." : "Cambios guardados.");
}

export async function setMatchStatus(id: string, fd: FormData) {
  const user = await requireAdmin();
  const status = str(fd, "status");
  if (!["SCHEDULED", "IN_PROGRESS", "CANCELLED", "SUSPENDED"].includes(status)) fail(`/admin/partidos/${id}`, "Estado no válido.");
  const before = await prisma.match.findUniqueOrThrow({ where: { id } });
  const reset = status === "SCHEDULED" || status === "CANCELLED";
  await prisma.match.update({
    where: { id },
    data: { status, ...(reset ? { validation: status === "CANCELLED" ? "VALIDATED" : "NONE", homeScore: null, awayScore: null, attendance: null, absentTeamId: null, played: false } : {}),
      ...(status === "CANCELLED" ? { validatedById: user.id, validatedAt: new Date() } : {}) },
  });
  await audit({ userId: user.id, action: "STATUS", entity: "Match", entityId: id,
    summary: `${await describe(id)}: ${STATUS_LABEL[before.status]} → ${STATUS_LABEL[status]}`, details: { antes: before.status, despues: status } });
  refresh();
  ok(`/admin/partidos/${id}`, `Estado cambiado a ${STATUS_LABEL[status]}.`);
}

export async function deleteMatch(id: string) {
  const user = await requireAdmin();
  const name = await describe(id);
  const before = await prisma.match.findUnique({ where: { id } });
  if (!before) fail("/admin/partidos", "El partido no existe.");
  await prisma.match.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Match", entityId: id, summary: `Eliminó el partido ${name}`, details: before });
  refresh();
  ok("/admin/partidos", "Partido eliminado.");
}

/** El administrador captura o corrige un resultado; queda validado de inmediato. */
export async function adminSaveResult(id: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `/admin/partidos/${id}`;
  const match = await prisma.match.findUniqueOrThrow({ where: { id }, include: { season: true } });
  const sport = await getSportOfLeague();
  const r = buildResult(
    { situation: str(fd, "situation"), absentSide: optStr(fd, "absentSide"), homeScore: int(fd, "homeScore"), awayScore: int(fd, "awayScore"), confirmed: true, notes: optStr(fd, "notes") },
    match, sport, match.season.forfeitScore,
  );
  if ("error" in r) fail(back, r.error);
  const reason = optStr(fd, "reason");
  if (match.validation === "VALIDATED" && !reason) fail(back, "Indica el motivo de la corrección del resultado oficial.");
  const update = { ...r.data, validation: "VALIDATED", validatedById: user.id, validatedAt: new Date(),
    ...(match.reportedById ? {} : { reportedById: user.id, reportedAt: new Date() }) };
  await prisma.match.update({ where: { id }, data: update });
  await audit({
    userId: user.id, action: "RESULT_EDIT", entity: "Match", entityId: id,
    summary: `${match.validation === "VALIDATED" ? "Corrigió" : "Registró y validó"} resultado de ${await describe(id)}: ${r.data.homeScore ?? "-"} - ${r.data.awayScore ?? "-"}${reason ? ` (motivo: ${reason})` : ""}`,
    details: diff(match, r.data),
  });
  refresh();
  ok(back, "Resultado guardado y publicado. La tabla de posiciones se actualizó.");
}

export async function validateMatch(id: string, fd?: FormData) {
  const user = await requireAdmin();
  const match = await prisma.match.findUniqueOrThrow({ where: { id } });
  const back = fd ? str(fd, "back") || `/admin/partidos/${id}` : `/admin/partidos/${id}`;
  if (match.validation !== "PENDING") fail(back, "Este resultado no está pendiente de validación.");
  await prisma.match.update({ where: { id }, data: { validation: "VALIDATED", validatedById: user.id, validatedAt: new Date() } });
  await audit({ userId: user.id, action: "VALIDATE", entity: "Match", entityId: id,
    summary: `Validó el resultado de ${await describe(id)}: ${match.homeScore ?? "-"} - ${match.awayScore ?? "-"} (${STATUS_LABEL[match.status]})` });
  refresh();
  ok(back, "Resultado validado y publicado oficialmente.");
}

export async function rejectMatch(id: string, fd: FormData) {
  const user = await requireAdmin();
  const back = str(fd, "back") || `/admin/partidos/${id}`;
  const reason = str(fd, "reason");
  if (!reason) fail(back, "Escribe el motivo del rechazo para que el árbitro lo corrija.");
  const match = await prisma.match.findUniqueOrThrow({ where: { id } });
  if (match.validation !== "PENDING") fail(back, "Este resultado no está pendiente de validación.");
  await prisma.match.update({ where: { id }, data: { validation: "REJECTED", adminNotes: reason } });
  await audit({ userId: user.id, action: "REJECT", entity: "Match", entityId: id, summary: `Rechazó el registro de ${await describe(id)}: ${reason}` });
  refresh();
  ok(back, "Registro rechazado. El árbitro podrá corregirlo.");
}

export async function unvalidateMatch(id: string) {
  const user = await requireAdmin();
  const match = await prisma.match.findUniqueOrThrow({ where: { id } });
  if (match.validation !== "VALIDATED") fail(`/admin/partidos/${id}`, "El resultado no está validado.");
  await prisma.match.update({ where: { id }, data: { validation: "PENDING", validatedById: null, validatedAt: null } });
  await audit({ userId: user.id, action: "UPDATE", entity: "Match", entityId: id, summary: `Retiró la publicación del resultado de ${await describe(id)}` });
  refresh();
  ok(`/admin/partidos/${id}`, "El resultado ya no es oficial y volvió a pendientes de validación.");
}

/**
 * Borra de una sola vez todos los partidos de una temporada (opcionalmente sólo de una fuerza),
 * con sus marcadores. Equipos, fuerzas, jugadores, canchas y cuentas no se tocan.
 * Pide escribir BORRAR para evitar accidentes.
 */
export async function deleteAllMatches(fd: FormData) {
  const user = await requireAdmin();
  const seasonId = str(fd, "seasonId");
  const categoryId = optStr(fd, "categoryId");
  const back = `/admin/partidos?temporada=${seasonId}${categoryId ? `&fuerza=${categoryId}` : ""}`;
  if (!seasonId) fail("/admin/partidos", "Selecciona la temporada.");
  if (str(fd, "confirmText").trim().toUpperCase() !== "BORRAR") fail(back, "Para borrar, escribe la palabra BORRAR en el cuadro.");
  const season = await prisma.season.findUnique({ where: { id: seasonId } });
  if (!season) fail("/admin/partidos", "La temporada no existe.");
  const category = categoryId ? await prisma.category.findUnique({ where: { id: categoryId } }) : null;
  const where = { seasonId, ...(categoryId ? { categoryId } : {}) };
  const { count } = await prisma.match.deleteMany({ where });
  const scope = `${category ? `de ${category.name} ` : ""}en ${season.name}`;
  await audit({ userId: user.id, action: "DELETE", entity: "Match", summary: `Borró ${count} partidos ${scope}`, details: { seasonId, categoryId, count } });
  refresh();
  ok(back, count === 0 ? "No había partidos que borrar." : `Se borraron ${count} partidos ${scope}. Las posiciones quedaron en cero.`);
}
