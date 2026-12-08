import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCategories, getLeague, getSeasonOrCurrent, getSeasonTeams, matchInclude } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { TeamBadge } from "@/components/TeamBadge";
import { StatusBadge, ValidationBadge } from "@/components/Badges";
import { fmtDate, fmtTime } from "@/lib/dates";
import { STATUS_LABEL, VALIDATION_LABEL } from "@/lib/constants";
import { DeleteAllMatches } from "./DeleteAllMatches";

export default async function AdminMatches({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const league = await getLeague();
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return <div className="card">Primero crea una temporada.</div>;
  const [seasons, rounds, teams, referees, venues] = await Promise.all([
    prisma.season.findMany({ where: { leagueId: league.id }, orderBy: { createdAt: "desc" } }),
    prisma.round.findMany({ where: { seasonId: season.id }, orderBy: { number: "asc" } }),
    getSeasonTeams(season.id, sp.fuerza),
    prisma.user.findMany({ where: { role: "REFEREE" }, orderBy: { name: "asc" } }),
    prisma.venue.findMany({ where: { leagueId: league.id }, orderBy: { name: "asc" } }),
  ]);
  const where: Prisma.MatchWhereInput = { seasonId: season.id };
  if (sp.fuerza) where.categoryId = sp.fuerza;
  if (sp.jornada) where.roundId = sp.jornada;
  if (sp.equipo) where.OR = [{ homeTeamId: sp.equipo }, { awayTeamId: sp.equipo }];
  if (sp.estado) where.status = sp.estado;
  if (sp.validacion) where.validation = sp.validacion;
  if (sp.cancha) where.venueId = sp.cancha === "none" ? null : sp.cancha;
  if (sp.arbitro) where.refereeId = sp.arbitro === "none" ? null : sp.arbitro;
  const matches = await prisma.match.findMany({ where, include: matchInclude, orderBy: [{ scheduledAt: "asc" }] });
  const categories = await getCategories();
  const bulkWhere: Prisma.MatchWhereInput = { seasonId: season.id, ...(sp.fuerza ? { categoryId: sp.fuerza } : {}) };
  const bulkTotal = await prisma.match.count({ where: bulkWhere });

  return (
    <>
      <PageHeader title="Partidos" subtitle={`${matches.length} partidos · ${season.name}`}
        actions={<><Link className="btn ghost" href="/admin/calendario">Ver calendario</Link><Link className="btn" href={`/admin/partidos/nuevo?temporada=${season.id}${sp.fuerza ? `&fuerza=${sp.fuerza}` : ""}`}>+ Programar partido</Link></>} />
      <Flash params={sp} />
      <CategoryTabs categories={categories} current={sp.fuerza} basePath="/admin/partidos" params={sp} allLabel="Todas las fuerzas" />
      <form className="filters card" method="get">
        {sp.fuerza && <input type="hidden" name="fuerza" value={sp.fuerza} />}
        <div className="field"><label>Temporada</label><select name="temporada" defaultValue={season.id}>{seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field"><label>Jornada</label><select name="jornada" defaultValue={sp.jornada ?? ""}><option value="">Todas</option>{rounds.map((r) => <option key={r.id} value={r.id}>Jornada {r.number}</option>)}</select></div>
        <div className="field"><label>Equipo</label><select name="equipo" defaultValue={sp.equipo ?? ""}><option value="">Todos</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div className="field"><label>Estado</label><select name="estado" defaultValue={sp.estado ?? ""}><option value="">Todos</option>{Object.entries(STATUS_LABEL).filter(([k]) => k !== "PENDING_REVIEW").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label>Validación</label><select name="validacion" defaultValue={sp.validacion ?? ""}><option value="">Todas</option>{Object.entries(VALIDATION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label>Cancha</label><select name="cancha" defaultValue={sp.cancha ?? ""}><option value="">Todas</option><option value="none">Sin cancha</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></div>
        <div className="field"><label>Árbitro</label><select name="arbitro" defaultValue={sp.arbitro ?? ""}><option value="">Todos</option><option value="none">Sin asignar</option>{referees.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div className="actions"><button className="btn dark">Filtrar</button><Link className="btn ghost" href={sp.fuerza ? `/admin/partidos?fuerza=${sp.fuerza}` : "/admin/partidos"}>Limpiar</Link></div>
      </form>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Fecha</th><th>Fuerza · J</th><th>Local</th><th className="num">Marcador</th><th>Visitante</th><th>Cancha</th><th>Árbitro</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <td className="nowrap">{fmtDate(m.scheduledAt)}<div className="small muted">{fmtTime(m.scheduledAt)}</div></td>
                  <td className="nowrap"><span className="badge cat">{m.category.name}</span> <span className="small muted">J{m.round?.number ?? "—"}</span></td>
                  <td><TeamBadge team={m.homeTeam} size={24} /></td>
                  <td className="num strong nowrap">{m.homeScore != null ? `${m.homeScore} - ${m.awayScore}` : "—"}</td>
                  <td><TeamBadge team={m.awayTeam} size={24} /></td>
                  <td className="small">{m.venue?.name ?? "—"}</td>
                  <td className="small">{m.referee?.name ?? <span style={{ color: "var(--bad)" }}>Sin asignar</span>}</td>
                  <td><div className="stack" style={{ gap: 4 }}><StatusBadge status={m.status} />{m.validation !== "NONE" && <ValidationBadge validation={m.validation} />}</div></td>
                  <td className="right"><Link className="btn ghost sm" href={`/admin/partidos/${m.id}`}>Gestionar</Link></td>
                </tr>
              ))}
              {matches.length === 0 && <tr><td colSpan={9} className="empty">No hay partidos con esos filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {bulkTotal > 0 && <DeleteAllMatches seasonId={season.id} seasonName={season.name} categoryId={sp.fuerza} categoryName={categories.find((c) => c.id === sp.fuerza)?.name} total={bulkTotal} />}
    </>
  );
}
