import { getLeague } from "@/lib/league";
import { saveLeague } from "@/app/actions/admin";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { LogoInput, SubmitButton } from "@/components/ClientBits";
import { SPORTS } from "@/lib/sports";

export default async function LeagueSettings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const league = await getLeague();
  return (
    <>
      <PageHeader title="Datos de la liga" subtitle="Nombre, logotipo, color principal y deporte." />
      <Flash params={sp} />
      <div className="card">
        <form action={saveLeague} className="form">
          <div className="form-grid">
            <div className="field"><label>Nombre de la liga *</label><input name="name" type="text" required defaultValue={league.name} /></div>
            <div className="field"><label>Nombre corto / siglas</label><input name="shortName" type="text" maxLength={12} defaultValue={league.shortName} /></div>
            <div className="field full"><label>Logotipo</label><LogoInput defaultValue={league.logo} /></div>
            <div className="field"><label>Color principal</label><input name="primaryColor" type="color" defaultValue={league.primaryColor} /><span className="help">Se usa en botones, menús y detalles de toda la plataforma.</span></div>
            <div className="field">
              <label>Deporte</label>
              <select name="sport" defaultValue={league.sport}>{Object.values(SPORTS).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select>
              <span className="help">Define posiciones, empates y el sistema de puntos sugerido para nuevas temporadas.</span>
            </div>
            <div className="field full"><label>Descripción (página pública)</label><textarea name="description" defaultValue={league.description ?? ""} /></div>
          </div>
          <div><SubmitButton>Guardar configuración</SubmitButton></div>
        </form>
      </div>
    </>
  );
}
