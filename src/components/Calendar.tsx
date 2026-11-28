import Link from "next/link";
import { dayKey, fmtDate, fmtTime, monthGrid, monthTitle, shiftMonth } from "@/lib/dates";
import type { MatchLite } from "./MatchCard";
import { StatusBadge } from "./Badges";
import { TeamBadge } from "./TeamBadge";

/** Calendario visual mensual (en celular se muestra como lista por día). */
export function MonthCalendar({ year, month, matches, baseHref, matchHref, extraQuery = "" }: {
  year: number; month: number; matches: MatchLite[]; baseHref: string;
  matchHref: (id: string) => string; extraQuery?: string;
}) {
  const weeks = monthGrid(year, month);
  const byDay = new Map<string, MatchLite[]>();
  for (const m of matches) {
    const k = dayKey(m.scheduledAt);
    byDay.set(k, [...(byDay.get(k) ?? []), m]);
  }
  const today = dayKey(new Date());
  const q = (m: string) => `${baseHref}?m=${m}${extraQuery ? `&${extraQuery}` : ""}`;
  const days = [...byDay.keys()].sort();

  return (
    <div className="card flush">
      <div className="card-head">
        <h3>{monthTitle(year, month)}</h3>
        <div className="row" style={{ gap: 6 }}>
          <Link className="btn ghost sm" href={q(shiftMonth(year, month, -1))}>‹ Anterior</Link>
          <Link className="btn ghost sm" href={`${baseHref}${extraQuery ? `?${extraQuery}` : ""}`}>Hoy</Link>
          <Link className="btn ghost sm" href={q(shiftMonth(year, month, 1))}>Siguiente ›</Link>
        </div>
      </div>
      <div className="cal-wrap" style={{ padding: 12 }}>
        <table className="cal">
          <thead>
            <tr>{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <th key={d}>{d}</th>)}</tr>
          </thead>
          <tbody>
            {weeks.map((w, i) => (
              <tr key={i}>
                {w.map((d) => (
                  <td key={d.key} className={`${d.inMonth ? "" : "out"} ${d.key === today ? "today" : ""}`}>
                    <div className="d">{d.day}</div>
                    {(byDay.get(d.key) ?? []).map((m) => (
                      <Link key={m.id} href={matchHref(m.id)} className={`ev ${m.status}`} title={`${m.homeTeam.name} vs ${m.awayTeam.name}`}>
                        <b>{fmtTime(m.scheduledAt)}</b> {m.homeTeam.shortName || m.homeTeam.name} vs {m.awayTeam.shortName || m.awayTeam.name}
                      </Link>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cal-list" style={{ padding: "0 16px 16px" }}>
        {days.length === 0 && <div className="empty">No hay partidos este mes.</div>}
        {days.map((k) => (
          <div key={k} className="day-group">
            <h4>{fmtDate(byDay.get(k)![0]!.scheduledAt, { weekday: "long", day: "numeric", month: "long" })}</h4>
            <div className="stack" style={{ gap: 8 }}>
              {byDay.get(k)!.map((m) => (
                <Link key={m.id} href={matchHref(m.id)} className="card" style={{ padding: 12 }}>
                  <div className="row between">
                    <b>{fmtTime(m.scheduledAt)}</b>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="row" style={{ marginTop: 6 }}>
                    <TeamBadge team={m.homeTeam} size={24} /> <span className="muted">vs</span> <TeamBadge team={m.awayTeam} size={24} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
