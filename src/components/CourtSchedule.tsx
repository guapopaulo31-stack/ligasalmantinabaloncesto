import Link from "next/link";
import { TeamLogo } from "./TeamBadge";
import { CourtTabs } from "./CourtTabs";
import { dayKey, fmtDate, fmtTime } from "@/lib/dates";

type TeamLite = { id: string; name: string; shortName?: string | null; logo?: string | null; color?: string | null };
export type CourtMatch = {
  id: string;
  scheduledAt: Date;
  status: string;
  venueId: string | null;
  homeTeam: TeamLite;
  awayTeam: TeamLite;
  category: { name: string; order: number } | null;
};
type Court = { id: string; name: string; address?: string | null };

/** Color fijo por fuerza (según su orden), para reconocerla de un vistazo. */
const CAT_COLORS = ["#c026d3", "#475569", "#16a34a", "#d97706", "#e30613", "#2563eb", "#0d9488"];
export function catColor(order: number) {
  return CAT_COLORS[(Math.max(order, 1) - 1) % CAT_COLORS.length]!;
}

/**
 * Próximos partidos agrupados por cancha. En escritorio se ven las canchas lado a lado;
 * en celular, una cancha a la vez con pestañas.
 */
export function CourtSchedule({ courts, matches }: { courts: Court[]; matches: CourtMatch[] }) {
  const groups = courts.map((c) => ({ ...c, matches: matches.filter((m) => m.venueId === c.id) }));
  const unassigned = matches.filter((m) => !m.venueId || !courts.some((c) => c.id === m.venueId));
  if (unassigned.length) groups.push({ id: "sin-cancha", name: "Cancha por definir", address: null, matches: unassigned });
  const multiDay = new Set(matches.map((m) => dayKey(m.scheduledAt))).size > 1;

  return (
    <CourtTabs tabs={groups.map((g, i) => ({ label: g.id === "sin-cancha" ? "Por definir" : g.name.split(" · ")[0]!, num: g.id === "sin-cancha" ? "?" : String(i + 1), count: g.matches.length }))}>
      {groups.map((g, i) => {
        let lastDay = "";
        return (
          <section key={g.id} className="court card flush">
            <header className="court-head">
              <span className="court-num">{g.id === "sin-cancha" ? "?" : i + 1}</span>
              <div style={{ minWidth: 0 }}>
                <h3>{g.name}</h3>
                <span className="small muted">{g.matches.length} {g.matches.length === 1 ? "partido" : "partidos"}{g.address ? ` · ${g.address}` : ""}</span>
              </div>
            </header>
            {g.matches.length === 0 && <div className="empty small">Sin partidos programados en esta cancha.</div>}
            <ol className="court-list">
              {g.matches.map((m) => {
                const day = dayKey(m.scheduledAt);
                const showDay = multiDay && day !== lastDay;
                lastDay = day;
                return (
                  <li key={m.id}>
                    {showDay && <div className="court-day">{fmtDate(m.scheduledAt, { weekday: "long" })}</div>}
                    <Link href={`/partido/${m.id}`} className="court-game">
                      <div className="cg-time">
                        <b>{fmtTime(m.scheduledAt)}</b>
                        {m.status === "IN_PROGRESS" && <span className="badge IN_PROGRESS">En juego</span>}
                      </div>
                      <div className="cg-body">
                        {m.category && (
                          <span className="cg-cat" style={{ background: catColor(m.category.order) }}>{m.category.name}</span>
                        )}
                        <div className="cg-team"><TeamLogo team={m.homeTeam} size={26} /><span>{m.homeTeam.name}</span></div>
                        <div className="cg-team"><TeamLogo team={m.awayTeam} size={26} /><span>{m.awayTeam.name}</span></div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </CourtTabs>
  );
}
