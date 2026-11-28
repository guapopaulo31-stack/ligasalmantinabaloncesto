import Link from "next/link";
import type { StandingRow } from "@/lib/standings";
import { TeamBadge } from "./TeamBadge";
import type { SportDefinition } from "@/lib/sports";

export function StandingsTable({ rows, sport, compact = false, teamHref = (id: string) => `/equipos/${id}` }: {
  rows: StandingRow[]; sport: SportDefinition; compact?: boolean; teamHref?: (id: string) => string;
}) {
  if (!rows.length) return <div className="empty">Aún no hay equipos inscritos en la temporada.</div>;
  return (
    <div className="table-wrap">
      <table className="table standings">
        <thead>
          <tr>
            <th className="num">#</th>
            <th>Equipo</th>
            <th className="num" title="Partidos jugados">PJ</th>
            <th className="num" title="Partidos ganados">PG</th>
            {sport.allowDraw && <th className="num" title="Partidos empatados">PE</th>}
            <th className="num" title="Partidos perdidos">PP</th>
            {!compact && <th className="num" title="Inasistencias">INA</th>}
            {!compact && <th className="num" title="Puntos a favor">{sport.labels.for}</th>}
            {!compact && <th className="num" title="Puntos en contra">{sport.labels.against}</th>}
            <th className="num" title="Diferencia de puntos">{sport.labels.diff}</th>
            <th className="num" title="Puntos acumulados en la liga">PTS</th>
            {!compact && <th>Racha</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.team.id} className={r.position <= 4 ? "top" : ""}>
              <td className="pos">{r.position}</td>
              <td><Link href={teamHref(r.team.id)}><TeamBadge team={r.team} size={28} /></Link></td>
              <td className="num">{r.played}</td>
              <td className="num">{r.won}</td>
              {sport.allowDraw && <td className="num">{r.drawn}</td>}
              <td className="num">{r.lost}</td>
              {!compact && <td className="num">{r.absences}</td>}
              {!compact && <td className="num">{r.pointsFor}</td>}
              {!compact && <td className="num">{r.pointsAgainst}</td>}
              <td className="num" style={{ color: r.diff > 0 ? "var(--ok)" : r.diff < 0 ? "var(--bad)" : undefined }}>
                {r.diff > 0 ? `+${r.diff}` : r.diff}
              </td>
              <td className="num pts">{r.points}</td>
              {!compact && (
                <td>
                  <span className="form-dots">
                    {r.form.map((f, i) => <span key={i} className={f}>{f}</span>)}
                  </span>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
