import { basketball } from "./basketball";
import { football } from "./football";
import { volleyball } from "./volleyball";
import type { SportDefinition } from "./types";

export type { SportDefinition };

export const SPORTS: Record<string, SportDefinition> = {
  [basketball.key]: basketball,
  [football.key]: football,
  [volleyball.key]: volleyball,
};

export function getSport(key: string | null | undefined): SportDefinition {
  return (key && SPORTS[key]) || basketball;
}
