import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/AdminUI";
import { ACTION_LABEL, ENTITY_LABEL } from "@/lib/audit";
import { fmtStamp, fromLocalInput } from "@/lib/dates";

const PAGE = 50;

export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.p ?? 1) || 1);
  const where: Prisma.AuditLogWhereInput = {};
  if (sp.entidad) where.entity = sp.entidad;
  if (sp.accion) where.action = sp.accion;
  if (sp.usuario) where.userId = sp.usuario;
  if (sp.q) where.summary = { contains: sp.q };
  const from = sp.desde ? fromLocalInput(sp.desde) : null;
  const to = sp.hasta ? fromLocalInput(sp.hasta) : null;
  if (from || to) where.createdAt = { ...(from ? { gte: from } : {}), ...(to ? { lt: new Date(to.getTime() + 86400000) } : {}) };
  if (!sp.accion && !sp.logins) where.NOT = { action: "LOGIN" };
  const [logs, total, users] = await Promise.all([
    prisma.auditLog.findMany({ where, include: { user: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    prisma.auditLog.count({ where }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const qs = (p: number) => `/admin/historial?${new URLSearchParams({ ...sp, p: String(p) }).toString()}`;
  const link = (l: (typeof logs)[number]) =>
    l.entityId && l.entity === "Match" ? `/admin/partidos/${l.entityId}` : l.entityId && l.entity === "Team" ? `/admin/equipos/${l.entityId}` : null;

  return (
    <>
      <PageHeader title="Historial de cambios" subtitle={`${total} registros · Quién hizo qué y cuándo`} />
      <form className="filters card" method="get">
        <div className="field"><label>Buscar</label><input type="search" name="q" defaultValue={sp.q ?? ""} placeholder="Equipo, árbitro, marcador…" /></div>
        <div className="field"><label>Módulo</label><select name="entidad" defaultValue={sp.entidad ?? ""}><option value="">Todos</option>{Object.entries(ENTITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label>Acción</label><select name="accion" defaultValue={sp.accion ?? ""}><option value="">Todas</option>{Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="field"><label>Usuario</label><select name="usuario" defaultValue={sp.usuario ?? ""}><option value="">Todos</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        <div className="field"><label>Desde</label><input type="date" name="desde" defaultValue={sp.desde ?? ""} /></div>
        <div className="field"><label>Hasta</label><input type="date" name="hasta" defaultValue={sp.hasta ?? ""} /></div>
        <div className="actions"><button className="btn dark">Filtrar</button><Link className="btn ghost" href="/admin/historial">Limpiar</Link></div>
      </form>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Módulo</th><th>Descripción</th></tr></thead>
            <tbody>
              {logs.map((l) => {
                const href = link(l);
                return (
                  <tr key={l.id}>
                    <td className="small nowrap">{fmtStamp(l.createdAt)}</td>
                    <td className="small">{l.user?.name ?? "Sistema"}</td>
                    <td><span className={`badge ${l.action === "VALIDATE" ? "VALIDATED" : l.action === "REJECT" || l.action === "DELETE" ? "REJECTED" : l.action === "REPORT" ? "PENDING" : l.action === "RESULT_EDIT" ? "IN_PROGRESS" : "NONE"}`}>{ACTION_LABEL[l.action] ?? l.action}</span></td>
                    <td className="small">{ENTITY_LABEL[l.entity] ?? l.entity}</td>
                    <td>
                      {href ? <Link href={href} className="accent">{l.summary}</Link> : l.summary}
                      {l.details && l.details !== "{}" && <details className="diff"><summary>Ver cambios</summary><pre>{JSON.stringify(JSON.parse(l.details), null, 2)}</pre></details>}
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 && <tr><td colSpan={5} className="empty">Sin registros.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {total > PAGE && (
        <div className="row">
          {page > 1 && <Link className="btn ghost sm" href={qs(page - 1)}>‹ Anteriores</Link>}
          <span className="small muted">Página {page} de {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total && <Link className="btn ghost sm" href={qs(page + 1)}>Siguientes ›</Link>}
        </div>
      )}
    </>
  );
}
