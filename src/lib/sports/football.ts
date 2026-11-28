import type { SportDefinition } from "./types";

export const football: SportDefinition = {
  key: "football",
  name: "Fútbol",
  scoreLabel: "Goles",
  allowDraw: true,
  defaultPoints: { win: 3, draw: 1, loss: 0, forfeitLoss: 0 },
  forfeitScore: 3,
  positions: ["Portero", "Defensa", "Mediocampista", "Delantero"],
  maxScore: 50,
  labels: { for: "GF", against: "GC", diff: "DIF" },
};
