import Link from "next/link";
import { prisma } from "@/lib/db";
import { getLeague, getSportOfLeague } from "@/lib/league";
import { createRound, createSeason, deleteCategory, deleteRound, deleteSeason, generateFixture, saveCategory, setCurrentSeason, setSeasonTeams, updateRound, updateSeason } from "@/app/actions/seasons";
import { getCategories, pickCategory } from "@/lib/league";
import { CategoryTabs } from "@/components/CategoryTabs";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";
import { TeamLogo } from "@/components/TeamBadge";
import { fmtDate, toDateInput } from "@/lib/dates";

export default async function SeasonsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [league, sport] = await Promise.all([getLeague(), getSportOfLeague()]);
  const seasons = await prisma.season.findMany({ where: { leagueId: league.id }, include: { _count: { select: { matches: true, teams: true } } }, orderBy: { createdAt: "desc" } });
  const sel = seasons.find((s) => s.id === sp.s) ?? seasons.find((s) => s.isCurrent) ?? seasons[0];
  const [rounds, allTeams, enrolled] = sel ? await Promise.all([
    prisma.round.findMany({ where: { seasonId: sel.id }, include: { _count: { select: { matches: true } }, matches: { select: { validation: true, status: true } } }, orderBy: { number: "asc" } }),
    prisma.team.findMany({ where: { leagueId: league.id }, orderBy: { name: "asc" } }),
    prisma.seasonTeam.findMany({ where: { seasonId: sel.id } }),
  ]) : [[], [], []];
  const [categories, cat] = await Promise.all([getCategories(), pickCategory(sp.fuerza)]);
  const enrolledIds = new Set(enrolled.filter((e) => e.categoryId === cat?.id).map((e) => e.teamId));
  const catMatches = sel ? await prisma.match.groupBy({ by: ["categoryId"], where: { seasonId: sel.id }, _count: true }) : [];
  const matchesIn = (id: string) => catMatches.find((c) => c.categoryId === id)?._count ?? 0;
  const enrolledIn = (id: string) => enrolled.filter((e) => e.categoryId === id).length;
  const nextRound = (rounds.at(-1)?.number ?? 0) + 1;

  return (
    <>
      <PageHeader title="Temporadas y jornadas" subtitle="Administra temporadas, sistema de puntos, equipos inscritos y jornadas." />
      <Flash params={sp} />
      <div className="grid" style={{ gridTemplateColumns: "280px minmax(0, 1fr)", alignItems: "start" }}>
        <div className="stack">
          <div className="card flush">
            <div className="card-head"><h3>Temporadas</h3></div>
            {seasons.map((s) => (
              <Link key={s.id} href={`/admin/temporadas?s=${s.id}`} style={{ display: "block", padding: "12px 18px", borderBottom: "1px solid var(--line)", background: s.id === sel?.id ? "#f6f6f8" : undefined }}>
                <div className="row between"><b>{s.name}</b>{s.isCurrent && <span className="badge accent">Actual</span>}</div>
                <div className="small muted">{s._count.teams} inscripciones · {s._count.matches} partidos</div>
              </Link>
            ))}
          </div>
          <div className="card">
            <h3>Nueva temporada</h3>
            <form action={createSeason} className="form">
              <div className="field"><label>Nombre *</label><input name="name" type="text" required placeholder="Temporada 2027" /></div>
              <div className="field"><label>Inicio</label><input name="startDate" type="date" /></div>
              <div className="field"><label>Fin</label><input name="endDate" type="date" /></div>
              <label className="checkbox"><input type="checkbox" name="isCurrent" /> Marcar como temporada actual</label>
              <label className="checkbox"><input type="checkbox" name="enrollAll" defaultChecked /> Copiar equipos y fuerzas de la temporada anterior</label>
              <SubmitButton>Crear temporada</SubmitButton>
            </form>
          </div>
        </div>

        {sel && (
          <div className="stack">
            <div className="card stack">
              <div className="row between">
                <h3 style={{ margin: 0 }}>{sel.name} {sel.isCurrent && <span className="badge accent">Actual</span>}</h3>
                <div className="row">
                  {!sel.isCurrent && <form action={setCurrentSeason.bind(null, sel.id)}><SubmitButton className="btn dark sm">Hacer temporada actual</SubmitButton></form>}
                  {!sel.isCurrent && sel._count.matches === 0 && <form action={deleteSeason.bind(null, sel.id)}><SubmitButton className="btn ghost sm" confirm="¿Eliminar esta temporada?">Eliminar</SubmitButton></form>}
                </div>
              </div>
              <form action={updateSeason.bind(null, sel.id)} className="form">
                <div className="form-grid">
                  <div className="field full"><label>Nombre</label><input name="name" type="text" defaultValue={sel.name} required /></div>
                  <div className="field"><label>Inicio</label><input name="startDate" type="date" defaultValue={toDateInput(sel.startDate)} /></div>
                  <div className="field"><label>Fin</label><input name="endDate" type="date" defaultValue={toDateInput(sel.endDate)} /></div>
                </div>
                <div className="label-text">Sistema de puntos ({sport.name})</div>
                <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                  <div className="field"><label>Victoria</label><input name="pointsWin" type="number" min={0} defaultValue={sel.pointsWin} /></div>
                  <div className="field" style={sport.allowDraw ? undefined : { opacity: 0.5 }}><label>Empate</label><input name="pointsDraw" type="number" min={0} defaultValue={sel.pointsDraw} /></div>
                  <div className="field"><label>Derrota</label><input name="pointsLoss" type="number" min={0} defaultValue={sel.pointsLoss} /></div>
                  <div className="field"><label>Derrota por no presentarse</label><input name="pointsForfeitLoss" type="number" min={0} defaultValue={sel.pointsForfeitLoss} /></div>
                  <div className="field"><label>Marcador por default</label><input name="forfeitScore" type="number" min={0} defaultValue={sel.forfeitScore} /></div>
                </div>
                <div><SubmitButton>Guardar temporada</SubmitButton></div>
              </form>
            </div>

            <div className="card flush">
              <div className="card-head"><h3>Fuerzas</h3><span className="small muted">Cada fuerza tiene su propia tabla de posiciones</span></div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Orden y nombre</th><th className="num">Equipos</th><th className="num">Partidos</th><th></th></tr></thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <form action={saveCategory} className="row" style={{ gap: 6 }}>
                            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="s" value={sel.id} />
                            <input name="order" type="number" defaultValue={c.order} style={{ width: 70, minHeight: 34, padding: "6px 8px" }} aria-label="Orden" />
                            <input name="name" type="text" defaultValue={c.name} required style={{ maxWidth: 220, minHeight: 34, padding: "6px 10px" }} aria-label="Nombre" />
                            <SubmitButton className="btn ghost sm" pendingText="…">Guardar</SubmitButton>
                          </form>
                        </td>
                        <td className="num">{enrolledIn(c.id)}</td>
                        <td className="num">{matchesIn(c.id)}</td>
                        <td className="right">{matchesIn(c.id) === 0 && <form action={deleteCategory.bind(null, c.id)}><SubmitButton className="btn ghost sm" confirm={`¿Eliminar la fuerza ${c.name}?`} pendingText="…">Eliminar</SubmitButton></form>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <form action={saveCategory} className="card-body filters" style={{ borderTop: "1px solid var(--line)" }}>
                <input type="hidden" name="s" value={sel.id} />
                <div className="field" style={{ maxWidth: 90 }}><label>Orden</label><input name="order" type="number" defaultValue={categories.length + 1} /></div>
                <div className="field"><label>Nueva fuerza</label><input name="name" type="text" required placeholder="Ej. Juvenil" /></div>
                <div className="actions"><SubmitButton>+ Agregar fuerza</SubmitButton></div>
              </form>
            </div>

            {cat && (
              <div className="card stack">
                <h3>Equipos inscritos en {cat.name} ({enrolledIds.size})</h3>
                <CategoryTabs categories={categories} current={cat.id} basePath="/admin/temporadas" params={{ s: sel.id }} />
                <form action={setSeasonTeams.bind(null, sel.id)} className="stack">
                  <input type="hidden" name="categoryId" value={cat.id} />
                  <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
                    {allTeams.map((t) => (
                      <label key={t.id} className="checkbox card" style={{ padding: 10 }}>
                        <input type="checkbox" name="teamIds" value={t.id} defaultChecked={enrolledIds.has(t.id)} />
                        <TeamLogo team={t} size={24} /> {t.name}
                      </label>
                    ))}
                  </div>
                  <div><SubmitButton className="btn dark">Guardar equipos de {cat.name}</SubmitButton></div>
                </form>
              </div>
            )}

            <div className="card flush">
              <div className="card-head"><h3>Jornadas ({rounds.length})</h3></div>
              <form action={createRound.bind(null, sel.id)} className="card-body filters" style={{ borderBottom: "1px solid var(--line)" }}>
                <div className="field" style={{ maxWidth: 110 }}><label>Número</label><input name="number" type="number" min={1} defaultValue={nextRound} required /></div>
                <div className="field"><label>Nombre (opcional)</label><input name="name" type="text" placeholder="Ej. Semifinal" /></div>
                <div className="field"><label>Fecha</label><input name="date" type="date" /></div>
                <div className="actions"><SubmitButton>+ Agregar jornada</SubmitButton></div>
              </form>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Jornada</th><th>Nombre y fecha</th><th className="num">Partidos</th><th className="num">Validados</th><th></th></tr></thead>
                  <tbody>
                    {rounds.map((r) => (
                      <tr key={r.id}>
                        <td className="strong">J{r.number}<div className="small muted">{fmtDate(r.date)}</div></td>
                        <td>
                          <form action={updateRound.bind(null, r.id)} className="row" style={{ gap: 6 }}>
                            <input name="name" type="text" defaultValue={r.name ?? ""} placeholder="Nombre" style={{ maxWidth: 160, minHeight: 34, padding: "6px 10px" }} />
                            <input name="date" type="date" defaultValue={toDateInput(r.date)} style={{ maxWidth: 160, minHeight: 34, padding: "6px 10px" }} />
                            <SubmitButton className="btn ghost sm" pendingText="…">Guardar</SubmitButton>
                          </form>
                        </td>
                        <td className="num"><Link className="accent" href={`/admin/partidos?temporada=${sel.id}&jornada=${r.id}`}>{r._count.matches}</Link></td>
                        <td className="num">{r.matches.filter((m) => m.validation === "VALIDATED").length}</td>
                        <td className="right nowrap">
                          <Link className="btn ghost sm" href={`/admin/partidos/nuevo?temporada=${sel.id}&jornada=${r.id}`}>+ Partido</Link>{" "}
                          {r._count.matches === 0 && <form action={deleteRound.bind(null, r.id)} style={{ display: "inline" }}><SubmitButton className="btn ghost sm" confirm={`¿Eliminar la jornada ${r.number}?`} pendingText="…">Eliminar</SubmitButton></form>}
                        </td>
                      </tr>
                    ))}
                    {rounds.length === 0 && <tr><td colSpan={5} className="empty">Sin jornadas. Agrégalas manualmente o usa el generador automático.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            {categories.some((c) => matchesIn(c.id) === 0) && (
              <div className="card stack">
                <h3>Generar calendario automático</h3>
                <p className="small muted">Crea todas las jornadas "todos contra todos" de una fuerza con sus equipos inscritos, asignando canchas y árbitros de forma rotativa. Sólo para fuerzas que aún no tienen partidos. Después puedes editar cada partido.</p>
                <form action={generateFixture.bind(null, sel.id)} className="form-grid">
                  <div className="field full"><label>Fuerza *</label><select name="categoryId">{categories.filter((c) => matchesIn(c.id) === 0).map((c) => <option key={c.id} value={c.id}>{c.name} ({enrolledIn(c.id)} equipos)</option>)}</select></div>
                  <div className="field"><label>Fecha de la jornada 1 *</label><input name="startDate" type="date" required /></div>
                  <div className="field"><label>Días entre jornadas</label><input name="interval" type="number" min={1} defaultValue={7} /></div>
                  <div className="field"><label>Horarios (separados por coma)</label><input name="times" type="text" defaultValue="16:00, 17:30, 19:00, 20:30" /></div>
                  <div className="field"><label className="checkbox" style={{ marginTop: 28 }}><input type="checkbox" name="twoLegs" /> Ida y vuelta</label></div>
                  <div className="full"><SubmitButton confirm="¿Generar el calendario completo?">Generar calendario</SubmitButton></div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
      <style>{`@media (max-width: 1000px){ .admin-content > .grid[style]{ grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
    </>
  );
}
