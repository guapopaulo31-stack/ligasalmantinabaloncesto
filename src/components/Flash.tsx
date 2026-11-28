/** Mensaje de confirmación o error tras una acción (se pasa por ?ok= o ?error= en la URL). */
export function Flash({ params }: { params: Record<string, string | string[] | undefined> }) {
  const ok = typeof params.ok === "string" ? params.ok : null;
  const error = typeof params.error === "string" ? params.error : null;
  if (!ok && !error) return null;
  return <div className={`alert ${error ? "error" : "ok"}`} role="status">{error ?? ok}</div>;
}
