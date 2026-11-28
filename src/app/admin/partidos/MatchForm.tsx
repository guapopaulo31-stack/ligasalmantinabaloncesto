import type { Match, Round, Season, Team, User, Venue } from "@prisma/client";
import { SubmitButton } from "@/components/ClientBits";
import { toLocalInput } from "@/lib/dates";
import { MatchTeamPicker } from "@/components/MatchTeamPicker";

export function MatchForm({ action, match, seasons, seasonId, teams, rounds, venues, referees, defaults, categories, teamCats }: {
  action: (fd: FormData) => Promise<void>;
  match?: Match | null;
  seasons: Season[];
  seasonId: string;
  teams: Team[];
  rounds: Round[];
  venues: Venue[];
  referees: Pick<User, "id" | "name">[];
  defaults?: { roundId?: string; scheduledAt?: string; categoryId?: string };
  categories: { id: string; name: string }[];
  teamCats: Record<string, string[]>;
}) {
  return (
    <form action={action} className="form">
      <div className="form-grid">
        <div className="field">
          <label>Temporada</label>
          <select name="seasonId" defaultValue={match?.seasonId ?? seasonId}>
            {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Jornada / fecha</label>
          <select name="roundId" defaultValue={match?.roundId ?? defaults?.roundId ?? ""}>
            <option value="">Sin jornada</option>
            {rounds.map((r) => <option key={r.id} value={r.id}>Jornada {r.number}{r.name ? ` · ${r.name}` : ""}</option>)}
          </select>
          <span className="help">Crea jornadas en Temporadas y jornadas.</span>
        </div>
        <MatchTeamPicker categories={categories} teams={teams.map((t) => ({ id: t.id, name: t.name, categoryIds: teamCats[t.id] ?? [] }))}
          defaults={{ categoryId: match?.categoryId ?? defaults?.categoryId, homeTeamId: match?.homeTeamId, awayTeamId: match?.awayTeamId }} />
        <div className="field">
          <label>Fecha y hora *</label>
          <input name="scheduledAt" type="datetime-local" required defaultValue={match ? toLocalInput(match.scheduledAt) : defaults?.scheduledAt ?? ""} />
        </div>
        <div className="field">
          <label>Cancha / ubicación</label>
          <select name="venueId" defaultValue={match?.venueId ?? ""}>
            <option value="">Por definir</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Árbitro responsable</label>
          <select name="refereeId" defaultValue={match?.refereeId ?? ""}>
            <option value="">Sin asignar</option>
            {referees.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Notas internas</label>
          <input name="adminNotes" type="text" defaultValue={match?.adminNotes ?? ""} placeholder="Sólo visibles para administradores y árbitro" />
        </div>
      </div>
      <div className="row">
        <SubmitButton>{match ? "Guardar cambios" : "Programar partido"}</SubmitButton>
        {!match && <label className="checkbox"><input type="checkbox" name="another" /> Programar otro después</label>}
      </div>
    </form>
  );
}
