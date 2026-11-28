export const ROLES = { ADMIN: "ADMIN", REFEREE: "REFEREE" } as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const MATCH_STATUS = {
  SCHEDULED: "SCHEDULED",
  IN_PROGRESS: "IN_PROGRESS",
  FINISHED: "FINISHED",
  SUSPENDED: "SUSPENDED",
  CANCELLED: "CANCELLED",
  NO_SHOW: "NO_SHOW",
} as const;
export type MatchStatus = (typeof MATCH_STATUS)[keyof typeof MATCH_STATUS];

export const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: "Programado",
  IN_PROGRESS: "En juego",
  FINISHED: "Finalizado",
  SUSPENDED: "Suspendido",
  CANCELLED: "Cancelado",
  NO_SHOW: "No presentado",
  PENDING_REVIEW: "Resultado por confirmar",
};

/** Situación especial que el árbitro selecciona al registrar */
export const ATTENDANCE = {
  BOTH: "BOTH",
  HOME_ABSENT: "HOME_ABSENT",
  AWAY_ABSENT: "AWAY_ABSENT",
  NONE: "NONE",
} as const;

export const SITUATION_LABEL: Record<string, string> = {
  BOTH: "Ambos equipos se presentaron",
  ONE_ABSENT: "Un equipo no se presentó",
  NONE: "Ninguno de los equipos se presentó",
  SUSPENDED: "El partido fue suspendido",
};

export const VALIDATION = {
  NONE: "NONE",
  PENDING: "PENDING",
  VALIDATED: "VALIDATED",
  REJECTED: "REJECTED",
} as const;

export const VALIDATION_LABEL: Record<string, string> = {
  NONE: "Sin registrar",
  PENDING: "Pendiente de validación",
  VALIDATED: "Validado (oficial)",
  REJECTED: "Rechazado",
};

export const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", REFEREE: "Árbitro" };
