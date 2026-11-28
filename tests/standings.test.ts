import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStandings, matchWinner } from "../src/lib/standings";
import { buildResult } from "../src/lib/result";
import { roundRobin } from "../src/lib/fixtures";
import { basketball } from "../src/lib/sports/basketball";
import { football } from "../src/lib/sports/football";
import { fromLocalInput, toLocalInput } from "../src/lib/dates";

const teams = [{ id: "A", name: "A" }, { id: "B", name: "B" }, { id: "C", name: "C" }];
const rules = { win: 2, draw: 1, loss: 1, forfeitLoss: 0 };
const d = (n: number) => new Date(2026, 0, n);

test("victoria, derrota y diferencia", () => {
  const rows = computeStandings(teams, [
    { homeTeamId: "A", awayTeamId: "B", homeScore: 80, awayScore: 70, status: "FINISHED", attendance: "BOTH", scheduledAt: d(1) },
  ], rules);
  const a = rows.find((r) => r.team.id === "A")!;
  const b = rows.find((r) => r.team.id === "B")!;
  assert.equal(a.position, 1);
  assert.deepEqual([a.played, a.won, a.points, a.diff], [1, 1, 2, 10]);
  assert.deepEqual([b.played, b.lost, b.points, b.diff], [1, 1, 1, -10]);
});

test("no presentación: el ausente suma inasistencia y 0 puntos", () => {
  const rows = computeStandings(teams, [
    { homeTeamId: "A", awayTeamId: "B", homeScore: 20, awayScore: 0, status: "NO_SHOW", attendance: "AWAY_ABSENT", absentTeamId: "B", scheduledAt: d(1) },
  ], rules);
  const b = rows.find((r) => r.team.id === "B")!;
  assert.deepEqual([b.played, b.lost, b.absences, b.points], [1, 1, 1, 0]);
  assert.equal(rows[0]!.team.id, "A");
});

test("ninguno se presentó: ambos pierden", () => {
  const rows = computeStandings(teams, [
    { homeTeamId: "A", awayTeamId: "B", homeScore: null, awayScore: null, status: "NO_SHOW", attendance: "NONE", scheduledAt: d(1) },
  ], rules);
  for (const id of ["A", "B"]) {
    const r = rows.find((x) => x.team.id === id)!;
    assert.deepEqual([r.absences, r.lost, r.points], [1, 1, 0]);
  }
});

test("suspendidos y cancelados no cuentan", () => {
  const rows = computeStandings(teams, [
    { homeTeamId: "A", awayTeamId: "B", homeScore: 30, awayScore: 20, status: "SUSPENDED", attendance: "BOTH", scheduledAt: d(1) },
    { homeTeamId: "A", awayTeamId: "C", homeScore: null, awayScore: null, status: "CANCELLED", attendance: null, scheduledAt: d(2) },
  ], rules);
  assert.ok(rows.every((r) => r.played === 0));
});

test("buildResult valida empates en básquetbol y permite en fútbol", () => {
  const m = { homeTeamId: "A", awayTeamId: "B" };
  assert.ok("error" in buildResult({ situation: "BOTH", homeScore: 70, awayScore: 70, confirmed: true }, m, basketball, 20));
  assert.ok("data" in buildResult({ situation: "BOTH", homeScore: 1, awayScore: 1, confirmed: true }, m, football, 3));
  assert.ok("error" in buildResult({ situation: "BOTH", homeScore: 70, awayScore: 60, confirmed: false }, m, basketball, 20));
  const r = buildResult({ situation: "ONE_ABSENT", absentSide: "home" }, m, basketball, 20);
  assert.ok("data" in r && r.data.absentTeamId === "A" && r.data.awayScore === 20 && r.data.status === "NO_SHOW");
  assert.ok("error" in buildResult({ situation: "SUSPENDED" }, m, basketball, 20));
  assert.equal(matchWinner({ homeTeamId: "A", awayTeamId: "B", homeScore: 0, awayScore: 20, status: "NO_SHOW", attendance: "HOME_ABSENT", scheduledAt: d(1) }), "B");
});

test("todos contra todos: cada par se enfrenta una vez", () => {
  const t = ["1", "2", "3", "4", "5"];
  const rounds = roundRobin(t);
  assert.equal(rounds.length, 5);
  const pairs = new Set(rounds.flat().map(([a, b]) => [a, b].sort().join("-")));
  assert.equal(pairs.size, 10);
});

test("zona horaria de la liga: ida y vuelta", () => {
  const dt = fromLocalInput("2026-11-28T18:30", "America/Mexico_City")!;
  assert.equal(dt.toISOString(), "2026-11-29T00:30:00.000Z");
  assert.equal(toLocalInput(dt, "America/Mexico_City"), "2026-11-28T18:30");
});
