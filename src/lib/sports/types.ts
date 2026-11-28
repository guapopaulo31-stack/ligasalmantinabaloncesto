/**
 * Definición de un deporte. Para agregar un deporte nuevo (fútbol, voleibol...)
 * basta con crear un archivo con su configuración y registrarlo en ./index.ts.
 * Las pantallas, la tabla de posiciones y los formularios leen estos valores.
 */
export interface SportDefinition {
  key: string;
  name: string;
  /** Cómo se llama el marcador: "Puntos", "Goles", "Sets" */
  scoreLabel: string;
  /** Si se permiten empates */
  allowDraw: boolean;
  /** Sistema de puntos por defecto para nuevas temporadas */
  defaultPoints: { win: number; draw: number; loss: number; forfeitLoss: number };
  /** Marcador que se asigna al equipo presente cuando el rival no se presenta */
  forfeitScore: number;
  /** Posiciones de juego disponibles para los jugadores */
  positions: string[];
  /** Rango válido de marcador para validar formularios */
  maxScore: number;
  /** Abreviaturas para la tabla */
  labels: { for: string; against: string; diff: string };
}
