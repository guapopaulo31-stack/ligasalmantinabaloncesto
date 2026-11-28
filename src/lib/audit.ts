import { prisma } from "./db";

/** Registra un cambio importante en el historial. */
export async function audit(params: {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  summary: string;
  details?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId ?? null,
      summary: params.summary,
      details: params.details === undefined ? null : JSON.stringify(params.details),
    },
  });
}

export const ACTION_LABEL: Record<string, string> = {
  CREATE: "Creación",
  UPDATE: "Edición",
  DELETE: "Eliminación",
  REPORT: "Registro de árbitro",
  VALIDATE: "Validación",
  REJECT: "Rechazo",
  RESULT_EDIT: "Corrección de resultado",
  STATUS: "Cambio de estado",
  LOGIN: "Inicio de sesión",
};

export const ENTITY_LABEL: Record<string, string> = {
  Match: "Partido",
  Team: "Equipo",
  Player: "Jugador",
  Season: "Temporada",
  Round: "Jornada",
  Venue: "Cancha",
  User: "Usuario",
  League: "Liga",
  Category: "Fuerza",
};
