import type { SportDefinition } from "./types";

// Reglamento tipo FIBA: victoria 2 pts, derrota 1 pt, derrota por no presentación 0 pts, marcador 20-0.
export const basketball: SportDefinition = {
  key: "basketball",
  name: "Baloncesto",
  scoreLabel: "Puntos",
  allowDraw: false,
  defaultPoints: { win: 2, draw: 1, loss: 1, forfeitLoss: 0 },
  forfeitScore: 20,
  positions: ["Base", "Escolta", "Alero", "Ala-pívot", "Pívot"],
  maxScore: 300,
  labels: { for: "PF", against: "PC", diff: "DIF" },
};
