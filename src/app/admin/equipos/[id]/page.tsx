import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { addPlayer, deletePlayer, deleteTeam, updatePlayer, updateTeam } from "@/app/actions/teams";
import { getCategories, getCurrentSeason, getSportOfLeague } from "@/lib/league";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";
import { TeamForm } from "../TeamForm";

export default async function EditTeam({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const team = await prisma.team.findUnique({ where: { id }, include: { players: { orderBy: { number: "asc" } } } });
  if (!team) notFound();
  const [season, sport] = await Promise.all([getCurrentSeason(), getSportOfLeague()]);
  const categories = await getCategories();
  const selected = season ? (await prisma.seasonTeam.findMany({ where: { seasonId: season.id, teamId: id } })).map((e) => e.categoryId) : [];
  const editing = sp.player;
  const positions = (
    <datalist id="positions">{sport.positions.map((p) => <option key={p} value={p} />)}</datalist>
  );

  return (
    <>
      <PageHeader title={team.name} subtitle="Datos del equipo y plantilla de jugadores"
        actions={<><Link className="btn ghost" href={`/equipos/${id}`} target="_blank">Ver página pública ↗</Link><Link className="btn ghost" href="/admin/equipos">← Volver</Link></>} />
      <Flash params={sp} />
      {positions}
      <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.1fr)", alignItems: "start" }}>
        <div className="card stack">
          <h3>Datos del equipo</h3>
          <TeamForm action={updateTeam.bind(null, id)} team={team} categories={categories} selected={selected} seasonName={season?.name} />
          <form action={deleteTeam.bind(null, id)} style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
            <SubmitButton className="btn danger sm" confirm={`¿Eliminar definitivamente ${team.name} y sus jugadores?`} pendingText="Eliminando…">Eliminar equipo</SubmitButton>
            <span className="small muted" style={{ marginLeft: 8 }}>Sólo es posible si no tiene partidos.</span>
          </form>
        </div>

        <div className="card flush">
          <div className="card-head"><h3>Jugadores ({team.players.length})</h3></div>
          <form action={addPlayer.bind(null, id)} className="card-body" style={{ borderBottom: "1px solid var(--line)", display: "grid", gridTemplateColumns: "80px 1fr 1fr auto", gap: 8, alignItems: "end" }}>
            <div className="field"><label>Número</label><input name="number" type="number" min={0} max={99} required /></div>
            <div className="field"><label>Nombre</label><input name="name" type="text" required /></div>
            <div className="field"><label>Posición</label><input name="position" type="text" list="positions" /></div>
            <SubmitButton pendingText="…">Agregar</SubmitButton>
          </form>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th className="num">#</th><th>Nombre</th><th>Posición</th><th></th></tr></thead>
              <tbody>
                {team.players.map((p) => editing === p.id ? (
                  <tr key={p.id}>
                    <td colSpan={4}>
                      <form action={updatePlayer.bind(null, p.id)} style={{ display: "grid", gridTemplateColumns: "70px 1fr 1fr auto auto", gap: 6, alignItems: "center" }}>
                        <input name="number" type="number" min={0} max={99} defaultValue={p.number} required />
                        <input name="name" type="text" defaultValue={p.name} required />
                        <input name="position" type="text" list="positions" defaultValue={p.position ?? ""} />
                        <SubmitButton className="btn sm" pendingText="…">Guardar</SubmitButton>
                        <Link className="btn ghost sm" href={`/admin/equipos/${id}`}>Cancelar</Link>
                      </form>
                    </td>
                  </tr>
                ) : (
                  <tr key={p.id}>
                    <td className="num strong">{p.number}</td>
                    <td>{p.name}</td>
                    <td className="muted">{p.position ?? "—"}</td>
                    <td className="right nowrap">
                      <Link className="btn ghost sm" href={`/admin/equipos/${id}?player=${p.id}`}>Editar</Link>{" "}
                      <form action={deletePlayer.bind(null, p.id)} style={{ display: "inline" }}>
                        <SubmitButton className="btn ghost sm" confirm={`¿Eliminar a ${p.name}?`} pendingText="…">Eliminar</SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
                {team.players.length === 0 && <tr><td colSpan={4} className="empty">Agrega el primer jugador con el formulario de arriba.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <style>{`@media (max-width: 1100px){ .admin-content > .grid[style]{ grid-template-columns: minmax(0, 1fr) !important; } } @media (max-width:600px){ form.card-body{ grid-template-columns: 70px 1fr !important; } }`}</style>
    </>
  );
}
