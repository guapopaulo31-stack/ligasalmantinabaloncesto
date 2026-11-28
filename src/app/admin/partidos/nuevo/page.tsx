import Link from "next/link";
import { createMatch } from "@/app/actions/matches";
import { getSeasonOrCurrent } from "@/lib/league";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { MatchForm } from "../MatchForm";
import { matchFormData } from "../data";

export default async function NewMatch({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const season = await getSeasonOrCurrent(sp.temporada);
  if (!season) return <div className="card">Primero crea una temporada.</div>;
  const data = await matchFormData(season.id);
  return (
    <>
      <PageHeader title="Programar partido" subtitle={season.name} actions={<Link className="btn ghost" href="/admin/partidos">← Volver</Link>} />
      <Flash params={sp} />
      {data.teams.length < 2 && <div className="alert warn">Necesitas al menos dos equipos inscritos en la temporada. <Link href="/admin/equipos/nuevo"><b>Registrar equipo</b></Link></div>}
      <div className="card"><MatchForm action={createMatch} seasonId={season.id} {...data} defaults={{ roundId: sp.jornada, scheduledAt: sp.fecha ? `${sp.fecha}T18:00` : undefined, categoryId: sp.fuerza }} /></div>
    </>
  );
}
