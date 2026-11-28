import { prisma } from "@/lib/db";
import { getLeague } from "@/lib/league";
import { deleteVenue, saveVenue } from "@/app/actions/admin";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";

export default async function VenuesPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const league = await getLeague();
  const venues = await prisma.venue.findMany({ where: { leagueId: league.id }, include: { _count: { select: { matches: true } } }, orderBy: { name: "asc" } });
  return (
    <>
      <PageHeader title="Canchas" subtitle="Lugares donde se disputan los partidos." />
      <Flash params={sp} />
      <div className="card">
        <form action={saveVenue} className="filters">
          <div className="field"><label>Nombre *</label><input name="name" type="text" required placeholder="Gimnasio Municipal" /></div>
          <div className="field"><label>Dirección</label><input name="address" type="text" /></div>
          <div className="actions"><SubmitButton>+ Agregar cancha</SubmitButton></div>
        </form>
      </div>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Nombre y dirección</th><th className="num">Partidos</th><th></th></tr></thead>
            <tbody>
              {venues.map((v) => (
                <tr key={v.id}>
                  <td>
                    <form action={saveVenue} className="row" style={{ gap: 6 }}>
                      <input type="hidden" name="id" value={v.id} />
                      <input name="name" type="text" defaultValue={v.name} required style={{ maxWidth: 240 }} />
                      <input name="address" type="text" defaultValue={v.address ?? ""} placeholder="Dirección" style={{ maxWidth: 280 }} />
                      <SubmitButton className="btn ghost sm" pendingText="…">Guardar</SubmitButton>
                    </form>
                  </td>
                  <td className="num">{v._count.matches}</td>
                  <td className="right"><form action={deleteVenue.bind(null, v.id)}><SubmitButton className="btn ghost sm" confirm={`¿Eliminar ${v.name}?`} pendingText="…">Eliminar</SubmitButton></form></td>
                </tr>
              ))}
              {venues.length === 0 && <tr><td colSpan={3} className="empty">No hay canchas registradas.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
