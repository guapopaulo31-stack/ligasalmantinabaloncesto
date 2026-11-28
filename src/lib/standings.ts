/**
 * Cálculo de la tabla de posiciones. Función pura (sin base de datos) para poder probarla
 * y reutilizarla con cualquier deporte: las reglas de puntos llegan como parámetro.
 * Sólo deben pasarse partidos VALIDADOS por el administrador.
 */
export interface StandingTeam {
  id: string;
  name: string;
  shortName?: string | null;
  logo?: string | null;
  color?: string | null;
}

export interface StandingMatch {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  attendance: string | null;
  absentTeamId?: string | null;
  scheduledAt: Date;
}

export interface PointsRules {
  win: number;
  draw: number;
  loss: number;
  forfeitLoss: number;
}

export interface StandingRow {
  position: number;
  team: StandingTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  absences: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
  points: number;
  form: ("G" | "P" | "E")[];
}

export function computeStandings(
  teams: StandingTeam[],
  matches: StandingMatch[],
  rules: PointsRules,
): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  for (const team of teams) {
    rows.set(team.id, {
      position: 0, team, played: 0, won: 0, drawn: 0, lost: 0, absences: 0,
      pointsFor: 0, pointsAgainst: 0, diff: 0, points: 0, form: [],
    });
  }

  const sorted = [...matches].sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());

  const win = (r: StandingRow) => { r.played++; r.won++; r.points += rules.win; r.form.push("G"); };
  const loss = (r: StandingRow) => { r.played++; r.lost++; r.points += rules.loss; r.form.push("P"); };
  const draw = (r: StandingRow) => { r.played++; r.drawn++; r.points += rules.draw; r.form.push("E"); };
  const forfeit = (r: StandingRow) => {
    r.played++; r.lost++; r.absences++; r.points += rules.forfeitLoss; r.form.push("P");
  };

  for (const m of sorted) {
    const home = rows.get(m.homeTeamId);
    const away = rows.get(m.awayTeamId);
    if (!home || !away) continue;

    const addScores = () => {
      if (m.homeScore == null || m.awayScore == null) return;
      home.pointsFor += m.homeScore; home.pointsAgainst += m.awayScore;
      away.pointsFor += m.awayScore; away.pointsAgainst += m.homeScore;
    };

    if (m.status === "FINISHED") {
      if (m.homeScore == null || m.awayScore == null) continue;
      addScores();
      if (m.homeScore > m.awayScore) { win(home); loss(away); }
      else if (m.homeScore < m.awayScore) { loss(home); win(away); }
      else { draw(home); draw(away); }
    } else if (m.status === "NO_SHOW") {
      if (m.attendance === "NONE") { forfeit(home); forfeit(away); continue; }
      const homeAbsent = m.attendance === "HOME_ABSENT" || m.absentTeamId === m.homeTeamId;
      addScores();
      if (homeAbsent) { forfeit(home); win(away); } else { win(home); forfeit(away); }
    }
    // SUSPENDED, CANCELLED, SCHEDULED, IN_PROGRESS no cuentan.
  }

  const list = [...rows.values()];
  for (const r of list) { r.diff = r.pointsFor - r.pointsAgainst; r.form = r.form.slice(-5); }
  list.sort((a, b) =>
    b.points - a.points ||
    b.diff - a.diff ||
    b.pointsFor - a.pointsFor ||
    b.won - a.won ||
    a.team.name.localeCompare(b.team.name, "es"),
  );
  list.forEach((r, i) => (r.position = i + 1));
  return list;
}

/** Ganador de un partido validado: id del equipo, "DRAW" o null si no aplica */
export function matchWinner(m: StandingMatch): string | "DRAW" | null {
  if (m.status === "FINISHED" && m.homeScore != null && m.awayScore != null) {
    if (m.homeScore > m.awayScore) return m.homeTeamId;
    if (m.awayScore > m.homeScore) return m.awayTeamId;
    return "DRAW";
  }
  if (m.status === "NO_SHOW") {
    if (m.attendance === "NONE") return null;
    if (m.attendance === "HOME_ABSENT" || m.absentTeamId === m.homeTeamId) return m.awayTeamId;
    return m.homeTeamId;
  }
  return null;
}
