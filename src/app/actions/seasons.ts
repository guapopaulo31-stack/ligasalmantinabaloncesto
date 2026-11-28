"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { bool, diff, fail, int, ok, optStr, str } from "@/lib/forms";
import { fromLocalInput } from "@/lib/dates";
import { getLeague, getSportOfLeague } from "@/lib/league";
import { roundRobin } from "@/lib/fixtures";

const BACK = "/admin/temporadas";

function points(fd: FormData, back: string) {
  const vals = {
    pointsWin: int(fd, "pointsWin"), pointsDraw: int(fd, "pointsDraw"), pointsLoss: int(fd, "pointsLoss"),
    pointsForfeitLoss: int(fd, "pointsForfeitLoss"), forfeitScore: int(fd, "forfeitScore"),
  };
  for (const [k, v] of Object.entries(vals)) if (v == null || Number.isNaN(v) || v < 0) fail(back, `Valor inválido en ${k}.`);
  return vals as Record<keyof typeof vals, number>;
}

export async function createSeason(fd: FormData) {
  const user = await requireAdmin();
  const league = await getLeague();
  const sport = await getSportOfLeague();
  const name = str(fd, "name");
  if (!name) fail(BACK, "El nombre de la temporada es obligatorio.");
  const makeCurrent = bool(fd, "isCurrent");
  if (makeCurrent) await prisma.season.updateMany({ where: { leagueId: league.id }, data: { isCurrent: false } });
  const season = await prisma.season.create({
    data: {
      leagueId: league.id, name, isCurrent: makeCurrent,
      startDate: fromLocalInput(str(fd, "startDate")), endDate: fromLocalInput(str(fd, "endDate")),
      pointsWin: sport.defaultPoints.win, pointsDraw: sport.defaultPoints.draw, pointsLoss: sport.defaultPoints.loss,
      pointsForfeitLoss: sport.defaultPoints.forfeitLoss, forfeitScore: sport.forfeitScore,
    },
  });
  if (bool(fd, "enrollAll")) {
    // Copia las inscripciones (equipo + fuerza) de la temporada más reciente
    const prev = await prisma.season.findFirst({ where: { leagueId: league.id, NOT: { id: season.id } }, orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }] });
    if (prev) {
      const entries = await prisma.seasonTeam.findMany({ where: { seasonId: prev.id } });
      await prisma.seasonTeam.createMany({ data: entries.map((e) => ({ seasonId: season.id, teamId: e.teamId, categoryId: e.categoryId })) });
    }
  }
  await audit({ userId: user.id, action: "CREATE", entity: "Season", entityId: season.id, summary: `Creó la temporada ${name}` });
  revalidatePath("/", "layout");
  ok(`${BACK}?s=${season.id}`, "Temporada creada.");
}

export async function updateSeason(id: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `${BACK}?s=${id}`;
  const before = await prisma.season.findUniqueOrThrow({ where: { id } });
  const name = str(fd, "name");
  if (!name) fail(back, "El nombre es obligatorio.");
  const data = { name, startDate: fromLocalInput(str(fd, "startDate")), endDate: fromLocalInput(str(fd, "endDate")), ...points(fd, back) };
  await prisma.season.update({ where: { id }, data });
  await audit({ userId: user.id, action: "UPDATE", entity: "Season", entityId: id, summary: `Editó la temporada ${name}`, details: diff(before, data) });
  revalidatePath("/", "layout");
  ok(back, "Temporada actualizada. La tabla se recalculó con el nuevo sistema de puntos.");
}

export async function setCurrentSeason(id: string) {
  const user = await requireAdmin();
  const s = await prisma.season.findUniqueOrThrow({ where: { id } });
  await prisma.season.updateMany({ where: { leagueId: s.leagueId }, data: { isCurrent: false } });
  await prisma.season.update({ where: { id }, data: { isCurrent: true } });
  await audit({ userId: user.id, action: "UPDATE", entity: "Season", entityId: id, summary: `Activó la temporada ${s.name} como actual` });
  revalidatePath("/", "layout");
  ok(`${BACK}?s=${id}`, `${s.name} es ahora la temporada actual.`);
}

export async function deleteSeason(id: string) {
  const user = await requireAdmin();
  const s = await prisma.season.findUniqueOrThrow({ where: { id } });
  const n = await prisma.match.count({ where: { seasonId: id } });
  if (n > 0) fail(`${BACK}?s=${id}`, `No se puede eliminar: la temporada tiene ${n} partidos.`);
  if (s.isCurrent) fail(`${BACK}?s=${id}`, "No se puede eliminar la temporada actual.");
  await prisma.season.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Season", entityId: id, summary: `Eliminó la temporada ${s.name}` });
  revalidatePath("/", "layout");
  ok(BACK, "Temporada eliminada.");
}

export async function setSeasonTeams(id: string, fd: FormData) {
  const user = await requireAdmin();
  const categoryId = str(fd, "categoryId");
  const back = `${BACK}?s=${id}&fuerza=${categoryId}`;
  const cat = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!cat) fail(back, "Selecciona una fuerza.");
  const ids = fd.getAll("teamIds").map(String);
  await prisma.$transaction([
    prisma.seasonTeam.deleteMany({ where: { seasonId: id, categoryId, teamId: { notIn: ids } } }),
    ...ids.map((teamId) => prisma.seasonTeam.upsert({
      where: { seasonId_teamId_categoryId: { seasonId: id, teamId, categoryId } },
      create: { seasonId: id, teamId, categoryId }, update: {},
    })),
  ]);
  await audit({ userId: user.id, action: "UPDATE", entity: "Season", entityId: id, summary: `Actualizó los equipos de ${cat.name} (${ids.length})` });
  revalidatePath("/", "layout");
  ok(back, `Equipos de ${cat.name} actualizados.`);
}

// ---------- Fuerzas ----------
export async function saveCategory(fd: FormData) {
  const user = await requireAdmin();
  const league = await getLeague();
  const id = optStr(fd, "id");
  const name = str(fd, "name");
  const back = `${BACK}?s=${str(fd, "s")}`;
  if (!name) fail(back, "El nombre de la fuerza es obligatorio.");
  const order = int(fd, "order") ?? 0;
  if (id) {
    await prisma.category.update({ where: { id }, data: { name, order: Number.isNaN(order) ? 0 : order } });
    await audit({ userId: user.id, action: "UPDATE", entity: "Category", entityId: id, summary: `Editó la fuerza ${name}` });
  } else {
    const c = await prisma.category.create({ data: { leagueId: league.id, name, order: Number.isNaN(order) ? 0 : order } });
    await audit({ userId: user.id, action: "CREATE", entity: "Category", entityId: c.id, summary: `Creó la fuerza ${name}` });
  }
  revalidatePath("/", "layout");
  ok(back, "Fuerza guardada.");
}

export async function deleteCategory(id: string) {
  const user = await requireAdmin();
  const c = await prisma.category.findUniqueOrThrow({ where: { id } });
  const n = await prisma.match.count({ where: { categoryId: id } });
  if (n > 0) fail(BACK, `No se puede eliminar ${c.name}: tiene ${n} partidos.`);
  await prisma.category.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Category", entityId: id, summary: `Eliminó la fuerza ${c.name}` });
  revalidatePath("/", "layout");
  ok(BACK, "Fuerza eliminada.");
}

export async function createRound(seasonId: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `${BACK}?s=${seasonId}`;
  const number = int(fd, "number");
  if (number == null || Number.isNaN(number) || number < 1) fail(back, "Número de jornada inválido.");
  const exists = await prisma.round.findUnique({ where: { seasonId_number: { seasonId, number } } });
  if (exists) fail(back, `La jornada ${number} ya existe.`);
  const r = await prisma.round.create({ data: { seasonId, number, name: optStr(fd, "name"), date: fromLocalInput(str(fd, "date")) } });
  await audit({ userId: user.id, action: "CREATE", entity: "Round", entityId: r.id, summary: `Creó la jornada ${number}` });
  revalidatePath("/", "layout");
  ok(back, `Jornada ${number} creada.`);
}

export async function updateRound(id: string, fd: FormData) {
  const user = await requireAdmin();
  const r = await prisma.round.findUniqueOrThrow({ where: { id } });
  const back = `${BACK}?s=${r.seasonId}`;
  const data = { name: optStr(fd, "name"), date: fromLocalInput(str(fd, "date")) };
  await prisma.round.update({ where: { id }, data });
  await audit({ userId: user.id, action: "UPDATE", entity: "Round", entityId: id, summary: `Editó la jornada ${r.number}`, details: diff(r, data) });
  revalidatePath("/", "layout");
  ok(back, "Jornada actualizada.");
}

export async function deleteRound(id: string) {
  const user = await requireAdmin();
  const r = await prisma.round.findUniqueOrThrow({ where: { id } });
  const back = `${BACK}?s=${r.seasonId}`;
  const n = await prisma.match.count({ where: { roundId: id } });
  if (n > 0) fail(back, `No se puede eliminar: la jornada tiene ${n} partidos.`);
  await prisma.round.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Round", entityId: id, summary: `Eliminó la jornada ${r.number}` });
  revalidatePath("/", "layout");
  ok(back, "Jornada eliminada.");
}

/** Genera jornadas y partidos "todos contra todos" para los equipos inscritos. */
export async function generateFixture(seasonId: string, fd: FormData) {
  const user = await requireAdmin();
  const back = `${BACK}?s=${seasonId}`;
  const start = str(fd, "startDate");
  const times = str(fd, "times").split(",").map((t) => t.trim()).filter((t) => /^\d{1,2}:\d{2}$/.test(t));
  const interval = int(fd, "interval") ?? 7;
  const twoLegs = bool(fd, "twoLegs");
  if (!start) fail(back, "Indica la fecha de la primera jornada.");
  if (!times.length) fail(back, "Indica al menos un horario, por ejemplo 16:00, 17:30.");
  const categoryId = str(fd, "categoryId");
  const cat = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!cat) fail(back, "Selecciona la fuerza.");
  const existing = await prisma.match.count({ where: { seasonId, categoryId } });
  if (existing > 0) fail(back, `${cat.name} ya tiene partidos en esta temporada. El generador sólo funciona con fuerzas sin partidos.`);
  const teams = (await prisma.seasonTeam.findMany({ where: { seasonId, categoryId }, include: { team: true } })).map((s) => s.team);
  if (teams.length < 2) fail(back, `Inscribe al menos 2 equipos en ${cat.name}.`);
  const venues = await prisma.venue.findMany();
  const referees = await prisma.user.findMany({ where: { role: "REFEREE", active: true } });
  let rounds = roundRobin(teams);
  if (twoLegs) rounds = [...rounds, ...rounds.map((r) => r.map(([a, b]) => [b, a] as [typeof a, typeof a]))];

  const startDate = fromLocalInput(`${start}T00:00`)!;
  let created = 0;
  for (const [i, pairs] of rounds.entries()) {
    const day = new Date(startDate.getTime() + i * interval * 86400000);
    const dayStr = new Date(day.getTime() + 12 * 3600000).toISOString().slice(0, 10);
    const round = await prisma.round.upsert({
      where: { seasonId_number: { seasonId, number: i + 1 } },
      create: { seasonId, number: i + 1, date: day },
      update: { date: day },
    });
    for (const [j, [home, away]] of pairs.entries()) {
      const time = times[j % times.length]!;
      const slot = Math.floor(j / times.length);
      const at = fromLocalInput(`${dayStr}T${time.padStart(5, "0")}`)!;
      await prisma.match.create({
        data: {
          seasonId, categoryId, roundId: round.id, homeTeamId: home.id, awayTeamId: away.id,
          scheduledAt: at,
          venueId: venues.length ? venues[slot % venues.length]!.id : null,
          refereeId: referees.length ? referees[j % referees.length]!.id : null,
        },
      });
      created++;
    }
  }
  await audit({ userId: user.id, action: "CREATE", entity: "Season", entityId: seasonId, summary: `Generó el calendario de ${cat.name}: ${rounds.length} jornadas, ${created} partidos` });
  revalidatePath("/", "layout");
  ok(back, `Calendario generado: ${rounds.length} jornadas y ${created} partidos. Puedes editar cada partido.`);
}
