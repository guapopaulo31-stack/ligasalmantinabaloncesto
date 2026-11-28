import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getSeasonOrCurrent, getSeasonTeams, matchInclude } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { rejectMatch, validateMatch } from "@/app/actions/matches";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { MatchCard } from "@/components/MatchCard";
import { SubmitButton } from "@/components/ClientBits";
import { TeamBadge } from "@/components/TeamBadge";
import { StatusBadge, ValidationBadge } from "@/components/Badges";
import { fmtDateTime, fmtStamp } from "@/lib/dates";

const TABS = [
  { key: "pendientes", label: "Pendientes de validación" },
  { key: "sin-registrar", label: "Sin registrar" },
  { key: "rechazados", label: "Rechazados" },
  { key: "todos", label: "Todos los resultados" },
];

export default async function AdminResults({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const tab = sp.tab ?? "pendientes";
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return null;
  const teams = await getSeasonTeams(season.id);
  const counts = await Promise.all([
    prisma.match.count({ where: { seasonId: season.id, validation: "PENDING" } }),
    prisma.match.count({ where: { seasonId: season.id, validation: "NONE", status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { lt: new Date() } } }),
    prisma.match.count({ where: { seasonId: season.id, validation: "REJECTED" } }),
  ]);

  const base: Prisma.MatchWhereInput = { seasonId: season.id, ...(sp.fuerza ? { categoryId: sp.fuerza } : {}) };
  if (sp.equipo) base.OR = [{ homeTeamId: sp.equipo }, { awayTeamId: sp.equipo }];
  const where: Prisma.MatchWhereInput =
    tab === "pendientes" ? { ...base, validation: "PENDING" }
    : tab === "rechazados" ? { ...base, validation: "REJECTED" }
    : tab === "sin-registrar" ? { ...base, validation: "NONE", status: { in: ["SCHEDULED", "IN_PROGRESS"] }, scheduledAt: { lt: new Date() } }
    : { ...base, validation: { in: ["VALIDATED", "PENDING", "REJECTED"] }, status: { not: "CANCELLED" } };
  const matches = await prisma.match.findMany({ where, include: matchInclude, orderBy: { scheduledAt: tab === "todos" ? "desc" : "asc" } });
  const back = `/admin/resultados?tab=${tab}${sp.fuerza ? `&fuerza=${sp.fuerza}` : ""}`;

  return (
    <>
      <PageHeader title="Resultados" subtitle="Revisa, valida y corrige los resultados registrados por los árbitros." />
      <Flash params={sp} />
      <CategoryTabs categories={await getCategories()} current={sp.fuerza} basePath="/admin/resultados" params={{ tab }} allLabel="Todas las fuerzas" />
      <div className="tabs">
        {TABS.map((t, i) => (
          <Link key={t.key} href={`/admin/resultados?tab=${t.key}${sp.fuerza ? `&fuerza=${sp.fuerza}` : ""}`} className={tab === t.key ? "active" : ""}>
            {t.label}{i < 3 && counts[i]! > 0 ? ` (${counts[i]})` : ""}
          </Link>
        ))}
      </div>
      {tab === "todos" && (
        <form className="filters card" method="get">
          <input type="hidden" name="tab" value="todos" />
          <div className="field"><label>Equipo</label><select name="equipo" defaultValue={sp.equipo ?? ""}><option value="">Todos</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div className="actions"><button className="btn dark">Filtrar</button></div>
        </form>
      )}

      {matches.length === 0 && <div className="card empty">{tab === "pendientes" ? "¡Todo al día! No hay resultados esperando validación." : "No hay partidos en esta sección."}</div>}

      {(tab === "pendientes" || tab === "rechazados") && (
        <div className="grid grid-2">
          {matches.map((m) => (
            <div key={m.id} className="stack" style={{ gap: 8 }}>
              <MatchCard m={m} mode="admin" href={`/admin/partidos/${m.id}`} />
              <div className="card small" style={{ padding: 14 }}>
                <div>Registrado por <b>{m.reportedBy?.name ?? "—"}</b> · {fmtStamp(m.reportedAt)}</div>
                {m.notes && <div className="muted">Observaciones: {m.notes}</div>}
                {tab === "rechazados" && m.adminNotes && <div style={{ color: "var(--bad)" }}>Motivo del rechazo: {m.adminNotes}</div>}
                {tab === "pendientes" && (
                  <div className="row" style={{ marginTop: 10 }}>
                    <form action={validateMatch.bind(null, m.id)}><input type="hidden" name="back" value={back} /><SubmitButton className="btn ok sm" pendingText="…">✓ Validar</SubmitButton></form>
                    <form action={rejectMatch.bind(null, m.id)} className="row" style={{ flex: 1, gap: 6 }}>
                      <input type="hidden" name="back" value={back} />
                      <input type="text" name="reason" placeholder="Motivo del rechazo" style={{ flex: 1, minWidth: 140, minHeight: 34, padding: "6px 10px" }} />
                      <SubmitButton className="btn danger sm" pendingText="…">Rechazar</SubmitButton>
                    </form>
                  </div>
                )}
                <Link href={`/admin/partidos/${m.id}`} className="accent" style={{ display: "inline-block", marginTop: 8 }}>Corregir o ver historial →</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {(tab === "todos" || tab === "sin-registrar") && matches.length > 0 && (
        <div className="card flush">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Fecha</th><th>Partido</th><th className="num">Marcador</th><th>Estado</th><th>Registró</th><th>Validó</th><th></th></tr></thead>
              <tbody>
                {matches.map((m) => (
                  <tr key={m.id}>
                    <td className="nowrap small">{fmtDateTime(m.scheduledAt)}<div className="muted"><span className="badge cat">{m.category.name}</span> J{m.round?.number ?? "—"}</div></td>
                    <td><TeamBadge team={m.homeTeam} size={22} /> <div style={{ height: 4 }} /><TeamBadge team={m.awayTeam} size={22} /></td>
                    <td className="num strong">{m.homeScore != null ? `${m.homeScore} - ${m.awayScore}` : "—"}</td>
                    <td><div className="stack" style={{ gap: 4 }}><StatusBadge status={m.status} />{m.validation !== "NONE" && <ValidationBadge validation={m.validation} />}</div></td>
                    <td className="small">{m.reportedBy?.name ?? (tab === "sin-registrar" ? <>Asignado: {m.referee?.name ?? "—"}</> : "—")}<div className="muted">{m.reportedAt ? fmtStamp(m.reportedAt) : ""}</div></td>
                    <td className="small">{m.validatedBy?.name ?? "—"}<div className="muted">{m.validatedAt ? fmtStamp(m.validatedAt) : ""}</div></td>
                    <td className="right"><Link className="btn ghost sm" href={`/admin/partidos/${m.id}`}>{tab === "sin-registrar" ? "Capturar" : "Ver / modificar"}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
