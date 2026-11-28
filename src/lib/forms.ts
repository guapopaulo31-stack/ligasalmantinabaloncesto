import { redirect } from "next/navigation";

export function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}
export function optStr(fd: FormData, key: string): string | null {
  const v = str(fd, key);
  return v === "" ? null : v;
}
export function int(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
}
export function bool(fd: FormData, key: string): boolean {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}

/** Redirige mostrando un mensaje de éxito */
export function ok(path: string, msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}ok=${encodeURIComponent(msg)}`);
}
/** Redirige mostrando un error */
export function fail(path: string, msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(msg)}`);
}

/** Diferencias entre dos objetos para el historial de cambios */
export function diff(before: object, after: object) {
  const out: Record<string, { antes: unknown; despues: unknown }> = {};
  const B = before as Record<string, unknown>;
  const A = after as Record<string, unknown>;
  for (const k of Object.keys(A)) {
    const a = B[k] instanceof Date ? (B[k] as Date).toISOString() : B[k];
    const b = A[k] instanceof Date ? (A[k] as Date).toISOString() : A[k];
    if (a !== b && !(a == null && b == null)) out[k] = { antes: a ?? null, despues: b ?? null };
  }
  return out;
}
