import type { Team } from "@prisma/client";
import { LogoInput, SubmitButton } from "@/components/ClientBits";

export function TeamForm({ action, team, categories, selected = [], seasonName }: {
  action: (fd: FormData) => Promise<void>; team?: Team | null; categories: { id: string; name: string }[]; selected?: string[]; seasonName?: string;
}) {
  return (
    <form action={action} className="form">
      <div className="form-grid">
        <div className="field"><label>Nombre del equipo *</label><input name="name" type="text" required defaultValue={team?.name} /></div>
        <div className="field"><label>Abreviatura</label><input name="shortName" type="text" maxLength={5} placeholder="Ej. TOR" defaultValue={team?.shortName ?? ""} /></div>
        <div className="field full"><label>Logotipo</label><LogoInput defaultValue={team?.logo} /><span className="help">PNG o JPG. Se ajusta automáticamente a 256 px.</span></div>
        <div className="field"><label>Color del equipo</label><input name="color" type="color" defaultValue={team?.color ?? "#ff6b00"} /></div>
        <div className="field"><label>Entrenador / responsable</label><input name="coachName" type="text" defaultValue={team?.coachName ?? ""} /></div>
        <div className="field"><label>Persona de contacto</label><input name="contactName" type="text" defaultValue={team?.contactName ?? ""} /></div>
        <div className="field"><label>Teléfono</label><input name="contactPhone" type="tel" defaultValue={team?.contactPhone ?? ""} /></div>
        <div className="field"><label>Correo electrónico</label><input name="contactEmail" type="email" defaultValue={team?.contactEmail ?? ""} /></div>
        <div className="field full">
          <label>Fuerzas en las que juega ({seasonName ?? "temporada actual"})</label>
          <div className="row" style={{ gap: 14 }}>
            {categories.map((c) => (
              <label key={c.id} className="checkbox"><input type="checkbox" name="categoryIds" value={c.id} defaultChecked={selected.includes(c.id)} /> {c.name}</label>
            ))}
          </div>
          <span className="help">Un equipo puede jugar en varias fuerzas. Cada fuerza tiene su propia tabla.</span>
          {team && <label className="checkbox"><input type="checkbox" name="active" defaultChecked={team.active} /><input type="hidden" name="active" value="false" /> Equipo activo</label>}
        </div>
      </div>
      <div><SubmitButton>{team ? "Guardar cambios" : "Registrar equipo"}</SubmitButton></div>
    </form>
  );
}
