import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { matchInclude, toPublic } from "@/lib/league";
import { MatchCard, roundLabel } from "@/components/MatchCard";
import { fmtLongDate, fmtTime } from "@/lib/dates";

export default async function PublicMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = await prisma.match.findUnique({ where: { id }, include: matchInclude });
  if (!raw) notFound();
  const m = toPublic(raw);
  return (
    <>
      <div className="page-head"><div className="container"><h1>{m.homeTeam.name} vs {m.awayTeam.name}</h1><p>{m.category.name} · {roundLabel(m.round)} · {fmtLongDate(m.scheduledAt)} · {fmtTime(m.scheduledAt)}</p></div></div>
      <div className="container section stack" style={{ maxWidth: 760 }}>
        <MatchCard m={m} />
        <div className="card">
          <div className="grid grid-2">
            <div><div className="label-text">Cancha</div>{m.venue?.name ?? "Por definir"}{m.venue?.address && <div className="small muted">{m.venue.address}</div>}</div>
            <div><div className="label-text">Árbitro</div>{m.referee?.name ?? "Por asignar"}</div>
          </div>
          {m.validation === "VALIDATED" && m.notes && <p className="small muted" style={{ marginTop: 12 }}>Observaciones: {m.notes}</p>}
          {m.status === "PENDING_REVIEW" && <div className="alert warn" style={{ marginTop: 12 }}>El resultado está siendo revisado por la administración y se publicará cuando sea validado.</div>}
        </div>
        <div className="row">
          <Link className="btn ghost" href={`/equipos/${m.homeTeamId}`}>Ver {m.homeTeam.name}</Link>
          <Link className="btn ghost" href={`/equipos/${m.awayTeamId}`}>Ver {m.awayTeam.name}</Link>
        </div>
      </div>
    </>
  );
}
