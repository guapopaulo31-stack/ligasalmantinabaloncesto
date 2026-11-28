import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCategories, getCurrentSeason, getLeague } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader } from "@/components/AdminUI";
import { TeamBadge } from "@/components/TeamBadge";
import { Flash } from "@/components/Flash";

export default async function AdminTeams({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [league, season] = await Promise.all([getLeague(), getCurrentSeason()]);
  const q = sp.q?.trim();
  const teams = await prisma.team.findMany({
    where: {
      leagueId: league.id,
      ...(q ? { OR: [{ name: { contains: q } }, { coachName: { contains: q } }] } : {}),
      ...(sp.fuerza ? { seasons: { some: { seasonId: season?.id ?? "", categoryId: sp.fuerza } } } : {}),
    },
    include: { _count: { select: { players: true } }, seasons: { where: { seasonId: season?.id ?? "" }, include: { category: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageHeader title="Equipos y jugadores" subtitle={`${teams.length} equipos registrados`} actions={<Link className="btn" href={`/admin/equipos/nuevo${sp.fuerza ? `?fuerza=${sp.fuerza}` : ""}`}>+ Nuevo equipo</Link>} />
      <Flash params={sp} />
      <CategoryTabs categories={await getCategories()} current={sp.fuerza} basePath="/admin/equipos" params={{ q }} allLabel="Todas las fuerzas" />
      <form className="filters card" method="get">
        {sp.fuerza && <input type="hidden" name="fuerza" value={sp.fuerza} />}
        <div className="field"><label>Buscar</label><input type="search" name="q" placeholder="Nombre del equipo o entrenador" defaultValue={q ?? ""} /></div>
        <div className="actions"><button className="btn dark">Buscar</button>{q && <Link className="btn ghost" href="/admin/equipos">Limpiar</Link>}</div>
      </form>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Equipo</th><th>Entrenador</th><th>Contacto</th><th className="num">Jugadores</th><th>Fuerzas</th><th></th></tr></thead>
            <tbody>
              {teams.map((t) => (
                <tr key={t.id}>
                  <td><TeamBadge team={t} href={`/admin/equipos/${t.id}`} /></td>
                  <td>{t.coachName ?? "—"}</td>
                  <td className="small">{t.contactPhone ?? ""}<div className="muted">{t.contactEmail ?? ""}</div></td>
                  <td className="num">{t._count.players}</td>
                  <td>{t.seasons.length ? <span className="row" style={{ gap: 4 }}>{t.seasons.sort((a, b) => a.category.order - b.category.order).map((e) => <span key={e.categoryId} className="badge cat">{e.category.name}</span>)}</span> : <span className="badge NONE">Sin fuerza</span>} {!t.active && <span className="badge CANCELLED">Inactivo</span>}</td>
                  <td className="right"><Link className="btn ghost sm" href={`/admin/equipos/${t.id}`}>Editar / jugadores</Link></td>
                </tr>
              ))}
              {teams.length === 0 && <tr><td colSpan={6} className="empty">No hay equipos.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
