/* Datos de ejemplo: Liga Salmantina de Baloncesto. Ejecutar: npm run db:seed
   Equipos y fuerzas reales; jugadores, árbitros y marcadores son de ejemplo. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { roundRobin } from "../src/lib/fixtures";
import { basketball } from "../src/lib/sports/basketball";
import { LEAGUE_LOGO } from "./logo-data";

const prisma = new PrismaClient();

let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1));

const CATEGORIES = ["Femenil", "Veteranos", "Segunda Fuerza", "Intermedia", "Primera Fuerza"];

// [nombre, fuerzas]
const TEAMS: [string, string[]][] = [
  ["Saeven Caps", ["Intermedia"]],
  ["Sarabia", ["Intermedia"]],
  ["Guerreros", ["Intermedia", "Veteranos"]],
  ["Barber Demond", ["Intermedia"]],
  ["Dorados", ["Intermedia", "Segunda Fuerza"]],
  ["Col. Guanajuato", ["Veteranos"]],
  ["Sharkas Team", ["Intermedia"]],
  ["Libres", ["Veteranos"]],
  ["Surtidora", ["Intermedia"]],
  ["Barber Shop Nery", ["Segunda Fuerza"]],
  ["Abejas", ["Intermedia"]],
  ["Guardianes ABX", ["Segunda Fuerza"]],
  ["Vanerilla", ["Intermedia"]],
  ["Luminarias", ["Femenil"]],
  ["Cuervos", ["Segunda Fuerza", "Intermedia"]],
  ["Golden Lux", ["Primera Fuerza"]],
  ["Grizzlies", ["Intermedia"]],
  ["SUTERM OP", ["Intermedia"]],
  ["Cuates", ["Primera Fuerza"]],
  ["Jordans", ["Femenil"]],
  ["Monkey Boys", ["Segunda Fuerza"]],
  ["Babuhnds", ["Primera Fuerza"]],
  ["Refineros", ["Intermedia"]],
  ["Oxigen", ["Intermedia"]],
  ["Texanos", ["Primera Fuerza"]],
  ["Rehneros", ["Intermedia"]],
  ["Black Shadow", ["Segunda Fuerza"]],
  ["Sección 117", ["Intermedia"]],
  ["Micas Jimbo", ["Intermedia"]],
  ["Huracanes", ["Veteranos", "Primera Fuerza"]],
  ["Cascaras", ["Femenil"]],
  ["Titanes", ["Veteranos"]],
  ["Abejas PS", ["Intermedia"]],
  ["Oxigen Academy", ["Femenil"]],
  ["Calavera Maiden", ["Intermedia"]],
  ["Linces", ["Femenil"]],
  ["Rovagu", ["Femenil"]],
  ["IRSA Importaciones", ["Intermedia"]],
  ["Sección 24", ["Primera Fuerza"]],
];
const COLORS = ["#111111", "#b91c1c", "#1d4ed8", "#15803d", "#ca8a04", "#7c3aed", "#0e7490", "#be185d", "#4b5563", "#ea580c", "#1e3a8a", "#065f46", "#9f1239"];
const MEN = ["Luis", "Carlos", "Diego", "Jorge", "Miguel", "Pablo", "Raúl", "Iván", "Óscar", "Emilio", "Bruno", "Daniel", "Hugo", "Tomás", "Adrián", "Mateo", "Ricardo", "Fernando"];
const WOMEN = ["Ana", "Sofía", "Valeria", "Fernanda", "Daniela", "Camila", "Mariana", "Paola", "Andrea", "Lucía", "Regina", "Ximena", "Karla", "Diana"];
const LAST = ["García", "López", "Martínez", "Hernández", "Pérez", "Sánchez", "Ramírez", "Torres", "Flores", "Rivera", "Gómez", "Díaz", "Cruz", "Morales", "Reyes", "Ruiz", "Mendoza", "Aguilar"];

function shortName(name: string, used: Set<string>) {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean);
  const cands = [
    words.length > 1 ? words.map((w) => w[0]).join("").slice(0, 4) : "",
    words[0]!.slice(0, 3),
    words[0]!.slice(0, 2) + (words[1]?.[0] ?? words[0]!.slice(-1)),
    words[0]!.slice(0, 4),
  ].map((s) => s.toUpperCase()).filter((s) => s.length >= 2);
  for (const c of cands) if (!used.has(c)) { used.add(c); return c; }
  let i = 2; while (used.has(cands[0]! + i)) i++; used.add(cands[0]! + i); return cands[0]! + i;
}

async function main() {
  // En producción (Vercel) se llama con --if-empty: solo carga datos si la base está vacía,
  // para no borrar nunca lo que la liga ya capturó.
  if (process.argv.includes("--if-empty") && (await prisma.user.count()) > 0) {
    console.log("La base ya tiene datos; no se cargan datos de ejemplo.");
    return;
  }
  await prisma.auditLog.deleteMany();
  await prisma.match.deleteMany();
  await prisma.round.deleteMany();
  await prisma.seasonTeam.deleteMany();
  await prisma.player.deleteMany();
  await prisma.team.deleteMany();
  await prisma.category.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.season.deleteMany();
  await prisma.league.deleteMany();
  await prisma.user.deleteMany();

  const league = await prisma.league.create({
    data: {
      name: "Liga Salmantina de Baloncesto",
      shortName: "LSB",
      sport: "basketball",
      primaryColor: "#e30613",
      logo: LEAGUE_LOGO,
      description: "Resultados, calendario y tablas oficiales de todas las fuerzas: Femenil, Veteranos, Segunda Fuerza, Intermedia y Primera Fuerza.",
    },
  });
  const cats = new Map<string, string>();
  for (const [i, name] of CATEGORIES.entries()) cats.set(name, (await prisma.category.create({ data: { leagueId: league.id, name, order: i + 1 } })).id);

  const admin = await prisma.user.create({ data: { name: "Administrador General", username: "admin", passwordHash: await bcrypt.hash("admin123", 10), role: "ADMIN" } });
  const refs = [];
  for (const [i, name] of ["Roberto Aguilar", "Patricia Molina", "Sergio Domínguez", "Alejandro Vega", "Mónica Rangel"].entries()) {
    refs.push(await prisma.user.create({ data: { name, username: `arbitro${i + 1}`, passwordHash: await bcrypt.hash("arbitro123", 10), role: "REFEREE" } }));
  }
  const venues = [];
  for (const v of [{ name: "Cancha 1 · Unidad Deportiva" }, { name: "Cancha 2 · Unidad Deportiva" }, { name: "Cancha Techada" }]) {
    venues.push(await prisma.venue.create({ data: { ...v, leagueId: league.id } }));
  }

  const now = new Date();
  const season = await prisma.season.create({
    data: {
      leagueId: league.id, name: "Temporada 2026", isCurrent: true,
      startDate: new Date(now.getTime() - 30 * 86400000), endDate: new Date(now.getTime() + 90 * 86400000),
      pointsWin: basketball.defaultPoints.win, pointsDraw: basketball.defaultPoints.draw, pointsLoss: basketball.defaultPoints.loss,
      pointsForfeitLoss: basketball.defaultPoints.forfeitLoss, forfeitScore: basketball.forfeitScore,
    },
  });

  const used = new Set<string>();
  const byCat = new Map<string, { id: string; name: string }[]>();
  for (const [ti, [name, fuerzas]] of TEAMS.entries()) {
    const team = await prisma.team.create({
      data: {
        leagueId: league.id, name, shortName: shortName(name, used), color: COLORS[ti % COLORS.length]!,
        seasons: { create: fuerzas.map((f) => ({ seasonId: season.id, categoryId: cats.get(f)! })) },
      },
    });
    for (const f of fuerzas) byCat.set(f, [...(byCat.get(f) ?? []), team]);
    const female = fuerzas.includes("Femenil");
    const numbers = new Set<number>();
    for (let p = 0; p < 8; p++) {
      let n = between(0, 55);
      while (numbers.has(n)) n = between(0, 55);
      numbers.add(n);
      const first = female ? WOMEN[between(0, WOMEN.length - 1)] : MEN[between(0, MEN.length - 1)];
      await prisma.player.create({ data: { teamId: team.id, number: n, name: `${first} ${LAST[between(0, LAST.length - 1)]}`, position: basketball.positions[p % 5] } });
    }
  }

  // Calendario por fuerza: 7 jornadas en fin de semana. Jornadas 1-4 jugadas, 5-7 por jugar.
  const fixtures = CATEGORIES.map((c) => ({ cat: c, rounds: roundRobin(byCat.get(c) ?? []) }));
  const nextSat = new Date(now);
  nextSat.setUTCDate(now.getUTCDate() + ((6 - now.getUTCDay() + 7) % 7));
  nextSat.setUTCHours(0, 0, 0, 0);
  const slotHours = [9, 10.5, 12, 13.5, 15, 16.5];

  for (let r = 0; r < 7; r++) {
    const sat = new Date(nextSat.getTime() + (r - 4) * 7 * 86400000);
    const round = await prisma.round.create({ data: { seasonId: season.id, number: r + 1, date: sat } });
    const games = fixtures.flatMap((f) => (f.rounds[r % f.rounds.length] ?? []).map((pair) => ({ cat: f.cat, pair })));
    for (const [i, g] of games.entries()) {
      const dayOffset = i < 18 ? 0 : 1; // sábado y domingo
      const k = i % 18;
      const when = new Date(sat.getTime() + dayOffset * 86400000 + (slotHours[Math.floor(k / 3)]! + 6) * 3600000); // hora local ≈ UTC-6
      const ref = refs[i % refs.length]!;
      const [home, away] = g.pair;
      const base = {
        seasonId: season.id, categoryId: cats.get(g.cat)!, roundId: round.id, homeTeamId: home.id, awayTeamId: away.id,
        scheduledAt: when, venueId: venues[k % 3]!.id, refereeId: ref.id,
      };
      if (when > now) { await prisma.match.create({ data: base }); continue; }
      const lastPlayed = r === 3;
      if (lastPlayed && i === 0) { await prisma.match.create({ data: base }); continue; } // pendiente de registrar (arbitro1)
      let data: Record<string, unknown> = {
        status: "FINISHED", attendance: "BOTH", played: true,
        homeScore: between(48, 92), awayScore: between(45, 90),
        reportedById: ref.id, reportedAt: new Date(when.getTime() + 2 * 3600000), notes: "Partido sin incidencias.",
      };
      if (data.homeScore === data.awayScore) data.homeScore = (data.homeScore as number) + 2;
      if ((r === 1 && i === 7) || (r === 2 && i === 2)) {
        data = { ...data, status: "NO_SHOW", attendance: "AWAY_ABSENT", absentTeamId: away.id, homeScore: 20, awayScore: 0, played: false,
          notes: `${away.name} no se presentó. Se esperó el tiempo de tolerancia.` };
      }
      const validated = !(lastPlayed && i >= 1 && i <= 4);
      const m = await prisma.match.create({
        data: { ...base, ...data, validation: validated ? "VALIDATED" : "PENDING",
          validatedById: validated ? admin.id : null, validatedAt: validated ? new Date(when.getTime() + 20 * 3600000) : null },
      });
      await prisma.auditLog.create({ data: { userId: ref.id, action: "REPORT", entity: "Match", entityId: m.id, createdAt: new Date(when.getTime() + 2 * 3600000),
        summary: `${ref.name} registró ${home.name} ${data.homeScore} - ${data.awayScore} ${away.name} (${g.cat})` } });
      if (validated) await prisma.auditLog.create({ data: { userId: admin.id, action: "VALIDATE", entity: "Match", entityId: m.id, createdAt: new Date(when.getTime() + 20 * 3600000),
        summary: `Resultado validado: ${home.name} ${data.homeScore} - ${data.awayScore} ${away.name} (${g.cat})` } });
    }
  }
  console.log("✔ Datos de ejemplo creados (Liga Salmantina de Baloncesto)");
  console.log("  Administrador: admin / admin123");
  console.log("  Árbitros: arbitro1 … arbitro5 / arbitro123");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
