import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { matchInclude, getSportOfLeague } from "@/lib/league";
import { adminSaveResult, deleteMatch, rejectMatch, setMatchStatus, unvalidateMatch, updateMatch, validateMatch } from "@/app/actions/matches";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { MatchCard, roundLabel } from "@/components/MatchCard";
import { SubmitButton } from "@/components/ClientBits";
import { StatusBadge, ValidationBadge } from "@/components/Badges";
import { MatchForm } from "../MatchForm";
import { matchFormData } from "../data";
import { fmtStamp } from "@/lib/dates";
import { situationOf } from "@/lib/result";
import { ACTION_LABEL } from "@/lib/audit";
import { ResultFields } from "@/components/ResultFields";

export default async function AdminMatchDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const m = await prisma.match.findUnique({ where: { id }, include: { ...matchInclude, season: true } });
  if (!m) notFound();
  const [data, sport, logs] = await Promise.all([
    matchFormData(m.seasonId),
    getSportOfLeague(),
    prisma.auditLog.findMany({ where: { entity: "Match", entityId: id }, include: { user: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <>
      <PageHeader title={`${m.homeTeam.name} vs ${m.awayTeam.name}`} subtitle={`${m.category.name} · ${roundLabel(m.round)} · ${m.season.name}`}
        actions={<Link className="btn ghost" href="/admin/partidos">← Partidos</Link>} />
      <Flash params={sp} />

      {m.validation === "PENDING" && (
        <div className="card" style={{ borderColor: "var(--warn)", borderWidth: 2 }}>
          <h3>Resultado pendiente de validación</h3>
          <p className="small">Registrado por <b>{m.reportedBy?.name ?? "—"}</b> el {fmtStamp(m.reportedAt)}. No aparece en la página pública hasta que lo valides.</p>
          {m.notes && <p className="small"><b>Observaciones del árbitro:</b> {m.notes}</p>}
          <div className="row" style={{ alignItems: "flex-start" }}>
            <form action={validateMatch.bind(null, id)}><input type="hidden" name="back" value={`/admin/partidos/${id}`} /><SubmitButton className="btn ok" pendingText="Validando…">✓ Validar y publicar</SubmitButton></form>
            <form action={rejectMatch.bind(null, id)} className="row" style={{ flex: 1, minWidth: 260 }}>
              <input type="hidden" name="back" value={`/admin/partidos/${id}`} />
              <input type="text" name="reason" placeholder="Motivo del rechazo (se le muestra al árbitro)" style={{ flex: 1, minWidth: 200 }} />
              <SubmitButton className="btn danger" pendingText="…">Rechazar</SubmitButton>
            </form>
          </div>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", alignItems: "start" }}>
        <div className="stack">
          <MatchCard m={m} mode="admin" />
          <div className="card small">
            <div className="grid grid-2">
              <div><div className="label-text">Estado</div><StatusBadge status={m.status} /></div>
              <div><div className="label-text">Validación</div><ValidationBadge validation={m.validation} /></div>
              <div><div className="label-text">Registró</div>{m.reportedBy?.name ?? "—"}<div className="muted">{fmtStamp(m.reportedAt)}</div></div>
              <div><div className="label-text">Validó</div>{m.validatedBy?.name ?? "—"}<div className="muted">{fmtStamp(m.validatedAt)}</div></div>
            </div>
            {m.notes && <p style={{ marginTop: 10 }}><b>Observaciones:</b> {m.notes}</p>}
            {m.adminNotes && <p><b>Notas internas:</b> {m.adminNotes}</p>}
          </div>

          <div className="card stack">
            <h3>{m.validation === "VALIDATED" ? "Modificar resultado oficial" : "Capturar resultado (administrador)"}</h3>
            <p className="small muted">Al guardar desde aquí el resultado queda validado y la tabla se actualiza de inmediato.</p>
            <form action={adminSaveResult.bind(null, id)} className="form">
              <ResultFields home={m.homeTeam} away={m.awayTeam} sport={sport} defaults={{ situation: situationOf(m), homeScore: m.homeScore, awayScore: m.awayScore, absentSide: m.absentTeamId ? (m.absentTeamId === m.homeTeamId ? "home" : "away") : null, notes: m.notes }} hideConfirm />
              {m.validation === "VALIDATED" && <div className="field"><label>Motivo de la corrección *</label><input name="reason" type="text" required placeholder="Ej. error de captura en el marcador" /></div>}
              <div><SubmitButton className="btn dark">Guardar resultado</SubmitButton></div>
            </form>
            {m.validation === "VALIDATED" && m.status !== "CANCELLED" && (
              <form action={unvalidateMatch.bind(null, id)}><SubmitButton className="btn ghost sm" confirm="El resultado dejará de ser oficial. ¿Continuar?">Retirar publicación (volver a pendiente)</SubmitButton></form>
            )}
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <h3>Editar / reprogramar</h3>
            <MatchForm action={updateMatch.bind(null, id)} match={m} seasonId={m.seasonId} {...data} />
          </div>
          <div className="card stack">
            <h3>Cambiar estado</h3>
            <div className="row">
              {m.status !== "SCHEDULED" && <form action={setMatchStatus.bind(null, id)}><input type="hidden" name="status" value="SCHEDULED" /><SubmitButton className="btn ghost sm" confirm="Se borrará el resultado capturado. ¿Continuar?">Volver a Programado</SubmitButton></form>}
              {m.status === "SCHEDULED" && <form action={setMatchStatus.bind(null, id)}><input type="hidden" name="status" value="IN_PROGRESS" /><SubmitButton className="btn ghost sm">Marcar En juego</SubmitButton></form>}
              {m.status !== "SUSPENDED" && <form action={setMatchStatus.bind(null, id)}><input type="hidden" name="status" value="SUSPENDED" /><SubmitButton className="btn ghost sm" confirm="¿Marcar el partido como suspendido?">Suspender</SubmitButton></form>}
              {m.status !== "CANCELLED" && <form action={setMatchStatus.bind(null, id)}><input type="hidden" name="status" value="CANCELLED" /><SubmitButton className="btn danger sm" confirm="¿Cancelar este partido?">Cancelar partido</SubmitButton></form>}
            </div>
            <p className="small muted">Para reprogramar un partido suspendido o cancelado, cambia la fecha en el formulario de arriba: volverá a Programado.</p>
            <form action={deleteMatch.bind(null, id)}><SubmitButton className="btn ghost sm" confirm="¿Eliminar definitivamente este partido?">Eliminar partido</SubmitButton></form>
          </div>
          <div className="card">
            <h3>Historial de cambios</h3>
            {logs.length === 0 ? <p className="muted small">Sin cambios registrados.</p> : (
              <div className="timeline">
                {logs.map((l) => (
                  <div className="item" key={l.id}>
                    <span className="dot" />
                    <div>
                      <div className="small"><b>{ACTION_LABEL[l.action] ?? l.action}</b> · {l.user?.name ?? "Sistema"} · <span className="muted">{fmtStamp(l.createdAt)}</span></div>
                      <div>{l.summary}</div>
                      {l.details && l.details !== "{}" && <details className="diff"><summary>Ver detalle</summary><pre>{JSON.stringify(JSON.parse(l.details), null, 2)}</pre></details>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`@media (max-width: 1100px){ .admin-content > .grid[style]{ grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
    </>
  );
}
