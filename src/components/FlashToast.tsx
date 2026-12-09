"use client";
import { useEffect, useState } from "react";

export function FlashToast({ kind, text }: { kind: "ok" | "error"; text: string }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (kind !== "ok") return; // los errores se quedan hasta que el usuario los cierre
    const t = setTimeout(() => setOpen(false), 5000);
    return () => clearTimeout(t);
  }, [kind, text]);
  if (!open) return null;
  return (
    <div className={`alert ${kind} toast`} role={kind === "error" ? "alert" : "status"}>
      <span>{text}</span>
      <button type="button" className="toast-close" aria-label="Cerrar mensaje" onClick={() => setOpen(false)}>×</button>
    </div>
  );
}
