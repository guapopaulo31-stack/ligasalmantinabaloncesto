import type { SportDefinition } from "./types";

export const volleyball: SportDefinition = {
  key: "volleyball",
  name: "Voleibol",
  scoreLabel: "Sets",
  allowDraw: false,
  defaultPoints: { win: 3, draw: 0, loss: 0, forfeitLoss: 0 },
  forfeitScore: 3,
  positions: ["Armador", "Opuesto", "Central", "Receptor", "Líbero"],
  maxScore: 5,
  labels: { for: "SF", against: "SC", diff: "DIF" },
};
