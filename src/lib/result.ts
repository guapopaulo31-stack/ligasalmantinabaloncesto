import type { SportDefinition } from "./sports";

/** Situaciones que puede elegir el árbitro (o el administrador) al registrar un partido */
export type Situation = "BOTH" | "ONE_ABSENT" | "NONE" | "SUSPENDED";

export interface ResultInput {
  situation: string;
  absentSide?: string | null; // "home" | "away"
  homeScore?: number | null;
  awayScore?: number | null;
  confirmed?: boolean;
  notes?: string | null;
}

export interface ResultData {
  status: string;
  attendance: string;
  absentTeamId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  played: boolean;
  notes: string | null;
}

/**
 * Convierte lo que capturó el árbitro en los datos del partido, aplicando las reglas del deporte.
 * Devuelve { error } si algo no es válido.
 */
export function buildResult(
  input: ResultInput,
  match: { homeTeamId: string; awayTeamId: string },
  sport: SportDefinition,
  forfeitScore: number,
): { data: ResultData } | { error: string } {
  const notes = input.notes?.trim() || null;
  const validScore = (n: number | null | undefined) => n != null && Number.isInteger(n) && n >= 0 && n <= sport.maxScore;

  switch (input.situation) {
    case "BOTH": {
      if (!validScore(input.homeScore) || !validScore(input.awayScore))
        return { error: `Captura un marcador válido (0 a ${sport.maxScore}) para ambos equipos.` };
      if (!sport.allowDraw && input.homeScore === input.awayScore)
        return { error: `En ${sport.name.toLowerCase()} no hay empates. Revisa el marcador final.` };
      if (!input.confirmed) return { error: "Confirma que el encuentro se realizó." };
      return { data: { status: "FINISHED", attendance: "BOTH", absentTeamId: null, homeScore: input.homeScore!, awayScore: input.awayScore!, played: true, notes } };
    }
    case "ONE_ABSENT": {
      if (input.absentSide !== "home" && input.absentSide !== "away") return { error: "Selecciona cuál equipo no se presentó." };
      const homeAbsent = input.absentSide === "home";
      return {
        data: {
          status: "NO_SHOW",
          attendance: homeAbsent ? "HOME_ABSENT" : "AWAY_ABSENT",
          absentTeamId: homeAbsent ? match.homeTeamId : match.awayTeamId,
          homeScore: homeAbsent ? 0 : forfeitScore,
          awayScore: homeAbsent ? forfeitScore : 0,
          played: false,
          notes,
        },
      };
    }
    case "NONE":
      return { data: { status: "NO_SHOW", attendance: "NONE", absentTeamId: null, homeScore: null, awayScore: null, played: false, notes } };
    case "SUSPENDED": {
      if (!notes) return { error: "Indica en observaciones el motivo de la suspensión." };
      const partial = validScore(input.homeScore) && validScore(input.awayScore);
      return { data: { status: "SUSPENDED", attendance: "BOTH", absentTeamId: null, homeScore: partial ? input.homeScore! : null, awayScore: partial ? input.awayScore! : null, played: false, notes } };
    }
    default:
      return { error: "Selecciona la situación del partido." };
  }
}

export function situationOf(m: { status: string; attendance: string | null }): Situation | "" {
  if (m.status === "SUSPENDED") return "SUSPENDED";
  if (m.status === "NO_SHOW") return m.attendance === "NONE" ? "NONE" : "ONE_ABSENT";
  if (m.status === "FINISHED") return "BOTH";
  return "";
}
