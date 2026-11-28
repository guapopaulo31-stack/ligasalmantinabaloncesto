import Link from "next/link";
import { createTeam } from "@/app/actions/teams";
import { getCategories, getCurrentSeason } from "@/lib/league";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { TeamForm } from "../TeamForm";

export default async function NewTeam({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const [season, categories] = await Promise.all([getCurrentSeason(), getCategories()]);
  return (
    <>
      <PageHeader title="Nuevo equipo" actions={<Link className="btn ghost" href="/admin/equipos">← Volver</Link>} />
      <Flash params={sp} />
      <div className="card"><TeamForm action={createTeam} seasonName={season?.name} categories={categories} selected={sp.fuerza ? [sp.fuerza] : []} /></div>
    </>
  );
}
