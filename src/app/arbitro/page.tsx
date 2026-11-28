import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireReferee } from "@/lib/auth";
import { matchInclude } from "@/lib/league";
import { Flash } from "@/components/Flash";
import { TeamBadge } from "@/components/TeamBadge";
import { StatusBadge, ValidationBadge } from "@/components/Badges";
import { fmtDateTime } from "@/lib/dates";
import { roundLabel, type MatchLite } from "@/components/MatchCard";

function RefCard({ m, cta, note }: { m: MatchLite & { venue?: { name: string } | null }; cta?: string; note?: React.ReactNode }) {
  return (
    <Link href={`/arbitro/partidos/${m.id}`} className="card ref-match">
      <div className="row between small muted"><span className="row" style={{ gap: 6 }}>{m.category && <span className="badge cat">{m.category.name}</span>}{roundLabel(m.round)}</span><span>{fmtDateTime(m.scheduledAt)}</span></div>
      <div className="stack" style={{ gap: 6, margin: "10px 0" }}>
        <div className="row between"><TeamBadge team={m.homeTeam} size={30} />{m.homeScore != null && <b style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem" }}>{m.homeScore}</b>}</div>
        <div className="row between"><TeamBadge team={m.awayTeam} size={30} />{m.awayScore != null && <b style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem" }}>{m.awayScore}</b>}</div>
      </div>
      <div className="row between small"><span className="muted">📍 {m.venue?.name ?? "Por definir"}</span><span className="row" style={{ gap: 4 }}><StatusBadge status={m.status} />{m.validation !== "NONE" && <ValidationBadge validation={m.validation} />}</span></div>
      {note}
      {cta && <div className="btn block lg cta">{cta}</div>}
    </Link>
  );
}

export default async function RefereeHome({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireReferee();
  const now = new Date();
  const soon = new Date(now.getTime() + 60 * 60 * 1000);
  const mine = { refereeId: user.id };
  const [pending, upcoming, history] = await Promise.all([
    prisma.match.findMany({
      where: { ...mine, status: { not: "CANCELLED" }, OR: [{ validation: "REJECTED" }, { validation: "NONE", scheduledAt: { lte: soon } }] },
      include: matchInclude, orderBy: { scheduledAt: "asc" },
    }),
    prisma.match.findMany({ where: { ...mine, status: "SCHEDULED", validation: "NONE", scheduledAt: { gt: soon } }, include: matchInclude, orderBy: { scheduledAt: "asc" }, take: 10 }),
    prisma.match.findMany({ where: { ...mine, validation: { in: ["PENDING", "VALIDATED"] } }, include: matchInclude, orderBy: { scheduledAt: "desc" }, take: 30 }),
  ]);
  const validated = history.filter((m) => m.validation === "VALIDATED").length;

  return (
    <>
      <Flash params={sp} />
      <div className="grid grid-3" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        <div className="card stat-card dark" style={{ padding: 14 }}><div className="label">Por registrar</div><div className="value">{pending.length}</div></div>
        <div className="card stat-card" style={{ padding: 14 }}><div className="label">Próximos</div><div className="value">{upcoming.length}</div></div>
        <div className="card stat-card" style={{ padding: 14 }}><div className="label">Arbitrados</div><div className="value">{validated}</div></div>
      </div>

      <section className="stack" style={{ gap: 10 }}>
        <div className="section-title"><h2>Pendientes de registrar</h2></div>
        {pending.length === 0 ? <div className="card empty">No tienes partidos por registrar. ¡Buen trabajo!</div> :
          pending.map((m) => (
            <RefCard key={m.id} m={m} cta={m.validation === "REJECTED" ? "Corregir registro" : "Registrar resultado"}
              note={m.validation === "REJECTED" && m.adminNotes ? <div className="alert error small" style={{ marginTop: 10 }}>El administrador pidió corregir: {m.adminNotes}</div> : null} />
          ))}
      </section>

      <section className="stack" style={{ gap: 10 }}>
        <div className="section-title"><h2>Próximos partidos asignados</h2></div>
        {upcoming.length === 0 ? <div className="card empty">Sin partidos próximos asignados.</div> : upcoming.map((m) => <RefCard key={m.id} m={m} />)}
      </section>

      <section className="stack" style={{ gap: 10 }}>
        <div className="section-title"><h2>Historial de partidos arbitrados</h2></div>
        {history.length === 0 ? <div className="card empty">Aún no hay partidos registrados.</div> : (
          <div className="card flush table-wrap">
            <table className="table">
              <tbody>
                {history.map((m) => (
                  <tr key={m.id}>
                    <td className="small"><Link href={`/arbitro/partidos/${m.id}`}>{fmtDateTime(m.scheduledAt)}</Link></td>
                    <td className="small nowrap"><span className="badge cat">{m.category.name}</span><br />{m.homeTeam.shortName ?? m.homeTeam.name} <b>{m.homeScore ?? "-"} - {m.awayScore ?? "-"}</b> {m.awayTeam.shortName ?? m.awayTeam.name}</td>
                    <td>{m.validation === "VALIDATED" ? <span className="badge VALIDATED">Oficial</span> : <span className="badge PENDING">Por validar</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
