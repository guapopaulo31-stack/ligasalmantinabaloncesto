import { deleteAllMatches } from "@/app/actions/matches";
import { SubmitButton } from "@/components/ClientBits";

/** Zona para borrar de una vez todos los partidos (p. ej. los de ejemplo). */
export function DeleteAllMatches({ seasonId, seasonName, categoryId, categoryName, total }: {
  seasonId: string; seasonName: string; categoryId?: string; categoryName?: string; total: number;
}) {
  const scope = categoryName ? `de ${categoryName} en ${seasonName}` : `de todas las fuerzas en ${seasonName}`;
  return (
    <details className="card" style={{ marginTop: 16, borderColor: "var(--bad)" }}>
      <summary className="strong" style={{ cursor: "pointer", color: "var(--bad)" }}>Borrar todos los partidos</summary>
      <p className="small">
        Borra los <strong>{total}</strong> partidos {scope}, con sus marcadores y resultados. Las posiciones y estadísticas
        quedan en cero. <strong>No</strong> se borran equipos, fuerzas, jugadores, canchas ni cuentas. Esto no se puede deshacer.
      </p>
      <p className="small muted">Si sólo quieres borrar una fuerza, elígela arriba primero.</p>
      <form action={deleteAllMatches} className="stack" style={{ gap: 8, maxWidth: 360 }}>
        <input type="hidden" name="seasonId" value={seasonId} />
        {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
        <div className="field">
          <label>Escribe BORRAR para confirmar</label>
          <input name="confirmText" autoComplete="off" required placeholder="BORRAR" />
        </div>
        <SubmitButton className="btn danger" pendingText="Borrando…" confirm={`¿Borrar ${total} partidos ${scope}? No se puede deshacer.`}>
          Borrar {total} partidos
        </SubmitButton>
      </form>
    </details>
  );
}
