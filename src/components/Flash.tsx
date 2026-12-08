import { FlashToast } from "./FlashToast";

/**
 * Mensaje de confirmación o error tras una acción (se pasa por ?ok= o ?error= en la URL).
 * Aparece flotando arriba de la pantalla para que se vea aunque la página se quede donde estaba.
 */
export function Flash({ params }: { params: Record<string, string | string[] | undefined> }) {
  const ok = typeof params.ok === "string" ? params.ok : null;
  const error = typeof params.error === "string" ? params.error : null;
  if (!ok && !error) return null;
  return <FlashToast key={`${error ? "e" : "o"}:${error ?? ok}:${Date.now()}`} kind={error ? "error" : "ok"} text={(error ?? ok)!} />;
}
