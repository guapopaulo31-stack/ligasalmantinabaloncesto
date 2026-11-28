"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { bool, diff, fail, int, ok, optStr, str } from "@/lib/forms";
import { getCurrentSeason, getLeague } from "@/lib/league";

function teamFields(fd: FormData, back: string) {
  const name = str(fd, "name");
  if (name.length < 2) fail(back, "El nombre del equipo es obligatorio.");
  const logo = optStr(fd, "logo");
  if (logo && (!logo.startsWith("data:image/") && !/^https?:\/\//.test(logo))) fail(back, "Logotipo no válido.");
  if (logo && logo.length > 1_500_000) fail(back, "El logotipo es demasiado grande.");
  return {
    name,
    shortName: optStr(fd, "shortName")?.toUpperCase().slice(0, 5) ?? null,
    color: str(fd, "color") || "#ff6b00",
    logo,
    coachName: optStr(fd, "coachName"),
    contactName: optStr(fd, "contactName"),
    contactPhone: optStr(fd, "contactPhone"),
    contactEmail: optStr(fd, "contactEmail"),
    active: fd.has("active") ? bool(fd, "active") : true,
  };
}

/** Fuerzas en las que juega el equipo en la temporada actual */
async function syncEnrollment(teamId: string, fd: FormData) {
  const season = await getCurrentSeason();
  if (!season) return;
  const ids = fd.getAll("categoryIds").map(String);
  await prisma.seasonTeam.deleteMany({ where: { seasonId: season.id, teamId, categoryId: { notIn: ids } } });
  for (const categoryId of ids) {
    await prisma.seasonTeam.upsert({
      where: { seasonId_teamId_categoryId: { seasonId: season.id, teamId, categoryId } },
      create: { seasonId: season.id, teamId, categoryId }, update: {},
    });
  }
}

export async function createTeam(fd: FormData) {
  const user = await requireAdmin();
  const league = await getLeague();
  const data = teamFields(fd, "/admin/equipos/nuevo");
  const team = await prisma.team.create({ data: { ...data, leagueId: league.id } });
  await syncEnrollment(team.id, fd);
  await audit({ userId: user.id, action: "CREATE", entity: "Team", entityId: team.id, summary: `Registró el equipo ${team.name}` });
  revalidatePath("/", "layout");
  ok(`/admin/equipos/${team.id}`, "Equipo registrado. Ahora agrega sus jugadores.");
}

export async function updateTeam(id: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `/admin/equipos/${id}`;
  const before = await prisma.team.findUniqueOrThrow({ where: { id } });
  const data = teamFields(fd, back);
  await prisma.team.update({ where: { id }, data });
  await syncEnrollment(id, fd);
  const d = diff(before, data);
  if (d.logo) d.logo = { antes: before.logo ? "(imagen)" : null, despues: data.logo ? "(imagen nueva)" : null };
  await audit({ userId: user.id, action: "UPDATE", entity: "Team", entityId: id, summary: `Editó el equipo ${data.name}`, details: d });
  revalidatePath("/", "layout");
  ok(back, "Equipo actualizado.");
}

export async function deleteTeam(id: string) {
  const user = await requireAdmin();
  const team = await prisma.team.findUniqueOrThrow({ where: { id } });
  const matches = await prisma.match.count({ where: { OR: [{ homeTeamId: id }, { awayTeamId: id }] } });
  if (matches > 0) {
    fail(`/admin/equipos/${id}`, `No se puede eliminar: el equipo tiene ${matches} partido(s). Desactívalo o quítalo de la temporada.`);
  }
  await prisma.team.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Team", entityId: id, summary: `Eliminó el equipo ${team.name}` });
  revalidatePath("/", "layout");
  ok("/admin/equipos", "Equipo eliminado.");
}

function playerFields(fd: FormData, back: string) {
  const name = str(fd, "name");
  const number = int(fd, "number");
  if (name.length < 2) fail(back, "El nombre del jugador es obligatorio.");
  if (number == null || Number.isNaN(number) || number < 0 || number > 99) fail(back, "El número debe estar entre 0 y 99.");
  return { name, number, position: optStr(fd, "position") };
}

export async function addPlayer(teamId: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `/admin/equipos/${teamId}`;
  const data = playerFields(fd, back);
  const dup = await prisma.player.findFirst({ where: { teamId, number: data.number, active: true } });
  if (dup) fail(back, `El número ${data.number} ya lo usa ${dup.name}.`);
  const p = await prisma.player.create({ data: { ...data, teamId } });
  await audit({ userId: user.id, action: "CREATE", entity: "Player", entityId: p.id, summary: `Registró al jugador #${p.number} ${p.name}` });
  revalidatePath("/", "layout");
  ok(back, "Jugador agregado.");
}

export async function updatePlayer(id: string, fd: FormData) {
  const user = await requireAdmin();
  const before = await prisma.player.findUniqueOrThrow({ where: { id } });
  const back = `/admin/equipos/${before.teamId}`;
  const data = playerFields(fd, back);
  const dup = await prisma.player.findFirst({ where: { teamId: before.teamId, number: data.number, active: true, NOT: { id } } });
  if (dup) fail(back, `El número ${data.number} ya lo usa ${dup.name}.`);
  await prisma.player.update({ where: { id }, data });
  await audit({ userId: user.id, action: "UPDATE", entity: "Player", entityId: id, summary: `Editó al jugador ${data.name}`, details: diff(before, data) });
  revalidatePath("/", "layout");
  ok(back, "Jugador actualizado.");
}

export async function deletePlayer(id: string) {
  const user = await requireAdmin();
  const p = await prisma.player.findUniqueOrThrow({ where: { id } });
  await prisma.player.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Player", entityId: id, summary: `Eliminó al jugador #${p.number} ${p.name}` });
  revalidatePath("/", "layout");
  ok(`/admin/equipos/${p.teamId}`, "Jugador eliminado.");
}
