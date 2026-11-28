import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireReferee } from "@/lib/auth";
import { getSportOfLeague, matchInclude } from "@/lib/league";
import { reportMatch, startMatch } from "@/app/actions/referee";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";
import { ResultFields } from "@/components/ResultFields";
import { StatusBadge, ValidationBadge } from "@/components/Badges";
import { TeamBadge } from "@/components/TeamBadge";
import { roundLabel } from "@/components/MatchCard";
import { fmtLongDate, fmtStamp, fmtTime } from "@/lib/dates";
import { situationOf } from "@/lib/result";

export default async function RefereeMatch({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireReferee();
  const m = await prisma.match.findUnique({ where: { id }, include: matchInclude });
  // Un árbitro sólo puede ver sus partidos asignados
  if (!m || m.refereeId !== user.id) notFound();
  const sport = await getSportOfLeague();
  const locked = m.validation === "VALIDATED" || m.status === "CANCELLED";
  const tooEarly = m.scheduledAt.getTime() - Date.now() > 60 * 60 * 1000;

  return (
    <>
      <Link href="/arbitro" className="small muted">← Mis partidos</Link>
      <Flash params={sp} />
      <div className="card stack" style={{ gap: 10 }}>
        <div className="row between small muted"><span className="row" style={{ gap: 6 }}><span className="badge cat">{m.category.name}</span>{roundLabel(m.round)}</span><span className="row" style={{ gap: 4 }}><StatusBadge status={m.status} />{m.validation !== "NONE" && <ValidationBadge validation={m.validation} />}</span></div>
        <div className="grid grid-2" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 10 }}>
          <div><div className="label-text">Local</div><TeamBadge team={m.homeTeam} size={34} /></div>
          <div><div className="label-text">Visitante</div><TeamBadge team={m.awayTeam} size={34} /></div>
          <div><div className="label-text">Fecha</div>{fmtLongDate(m.scheduledAt)}</div>
          <div><div className="label-text">Hora</div>{fmtTime(m.scheduledAt)}</div>
          <div className="full" style={{ gridColumn: "1 / -1" }}><div className="label-text">Cancha</div>{m.venue?.name ?? "Por definir"} {m.venue?.address && <span className="muted small">· {m.venue.address}</span>}</div>
        </div>
        {m.adminNotes && m.validation !== "REJECTED" && <div className="alert info small">Nota de la administración: {m.adminNotes}</div>}
        {m.status === "SCHEDULED" && !tooEarly && !locked && (
          <form action={startMatch.bind(null, id)}><SubmitButton className="btn dark block">▶ Marcar partido En juego</SubmitButton></form>
        )}
      </div>

      {m.validation === "REJECTED" && m.adminNotes && <div className="alert error">El administrador rechazó el registro: <b>{m.adminNotes}</b>. Corrige y vuelve a enviar.</div>}
      {m.validation === "PENDING" && <div className="alert warn">Enviaste este resultado el {fmtStamp(m.reportedAt)}. Está pendiente de validación; aún puedes corregirlo.</div>}

      {locked ? (
        <div className="alert ok">{m.status === "CANCELLED" ? "Este partido fue cancelado por la administración." : "Resultado validado y publicado. Si hay un error, contacta al administrador."}</div>
      ) : tooEarly ? (
        <div className="alert info">El registro del resultado se habilita una hora antes del inicio del partido.</div>
      ) : (
        <form action={reportMatch.bind(null, id)} className="card stack">
          <h2 style={{ margin: 0 }}>Registrar partido</h2>
          <ResultFields home={m.homeTeam} away={m.awayTeam} sport={sport}
            defaults={{ situation: situationOf(m) || "BOTH", homeScore: m.homeScore, awayScore: m.awayScore, absentSide: m.absentTeamId ? (m.absentTeamId === m.homeTeamId ? "home" : "away") : null, notes: m.notes }} />
          <SubmitButton className="btn lg block" pendingText="Enviando…">Enviar resultado al administrador</SubmitButton>
          <p className="small muted center" style={{ margin: 0 }}>El resultado se publicará cuando el administrador lo valide.</p>
        </form>
      )}
    </>
  );
}
