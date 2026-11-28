import Link from "next/link";
import { TeamLogo } from "./TeamBadge";
import { StatusBadge, ValidationBadge } from "./Badges";
import { fmtDateTime } from "@/lib/dates";
import { matchWinner } from "@/lib/standings";

type TeamLite = { id: string; name: string; shortName?: string | null; logo?: string | null; color?: string | null };
export type MatchLite = {
  id: string;
  scheduledAt: Date;
  status: string;
  validation: string;
  homeScore: number | null;
  awayScore: number | null;
  attendance: string | null;
  absentTeamId: string | null;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: TeamLite;
  awayTeam: TeamLite;
  venue?: { name: string } | null;
  round?: { number: number; name?: string | null } | null;
  referee?: { name: string } | null;
  category?: { name: string } | null;
};

export function roundLabel(r?: { number: number; name?: string | null } | null) {
  if (!r) return "Sin jornada";
  return r.name ? `Jornada ${r.number} · ${r.name}` : `Jornada ${r.number}`;
}

/**
 * Tarjeta de partido. mode="public" sólo muestra marcador si el resultado está validado.
 */
export function MatchCard({ m, mode = "public", href }: { m: MatchLite; mode?: "public" | "admin"; href?: string }) {
  const official = m.validation === "VALIDATED";
  const showScore = (official || mode === "admin") && m.homeScore != null && m.awayScore != null;
  const winner = official || mode === "admin" ? matchWinner(m) : null;
  const homeW = winner === m.homeTeamId;
  const awayW = winner === m.awayTeamId;

  const body = (
    <div className="card match">
      <div className="match-meta">
        <span className="row" style={{ gap: 6 }}>{m.category && <span className="badge cat">{m.category.name}</span>}{roundLabel(m.round)}</span>
        <span>{fmtDateTime(m.scheduledAt)}</span>
      </div>
      <div className="match-row">
        <div className="side">
          <TeamLogo team={m.homeTeam} size={38} />
          <span className={`team-name ${homeW ? "winner" : ""}`}>{m.homeTeam.name}</span>
        </div>
        {showScore ? (
          <div className="score">
            <span className={homeW ? "w" : awayW ? "l" : ""}>{m.homeScore}</span>
            <span className="muted">-</span>
            <span className={awayW ? "w" : homeW ? "l" : ""}>{m.awayScore}</span>
          </div>
        ) : (
          <div className="vs">VS</div>
        )}
        <div className="side away">
          <TeamLogo team={m.awayTeam} size={38} />
          <span className={`team-name ${awayW ? "winner" : ""}`}>{m.awayTeam.name}</span>
        </div>
      </div>
      <div className="match-foot">
        <span className="muted">📍 {m.venue?.name ?? "Cancha por definir"}</span>
        <span className="row" style={{ gap: 6 }}>
          <StatusBadge status={m.status} />
          {mode === "admin" && m.validation !== "NONE" && <ValidationBadge validation={m.validation} />}
        </span>
      </div>
      {(official || mode === "admin") && m.status === "NO_SHOW" && (
        <div className="small" style={{ color: "var(--bad)" }}>
          {m.attendance === "NONE"
            ? "Ninguno de los equipos se presentó"
            : `No se presentó: ${m.absentTeamId === m.homeTeamId || m.attendance === "HOME_ABSENT" ? m.homeTeam.name : m.awayTeam.name}`}
        </div>
      )}
    </div>
  );
  return href ? <Link href={href} style={{ display: "block" }}>{body}</Link> : body;
}
