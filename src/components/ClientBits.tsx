"use client";
import { useFormStatus } from "react-dom";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SubmitButton({ children, className = "btn", pendingText = "Guardando…", confirm: confirmText, name, value }: {
  children: ReactNode; className?: string; pendingText?: string; confirm?: string; name?: string; value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      name={name}
      value={value}
      onClick={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function NavLink({ href, children, className = "", exact = false }: { href: string; children: ReactNode; className?: string; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return <Link href={href} className={`${className} ${active ? "active" : ""}`.trim()}>{children}</Link>;
}

export function PublicNav({ links }: { links: { href: string; label: string; exact?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="menu-toggle" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
      <nav className={`pub-nav ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
        {links.map((l) => <NavLink key={l.href} href={l.href} exact={l.exact}>{l.label}</NavLink>)}
        <Link href="/login" className="login">Acceso</Link>
      </nav>
    </>
  );
}

export function AdminShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="admin">
      <aside className={`sidebar ${open ? "open" : ""}`} onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
        {sidebar}
      </aside>
      <div className={`sidebar-backdrop ${open ? "open" : ""}`} onClick={() => setOpen(false)} />
      <div className="admin-main">
        <button className="btn dark sm admin-toggle" style={{ position: "fixed", bottom: 16, right: 16, zIndex: 35, borderRadius: 999, padding: "12px 16px" }} onClick={() => setOpen(true)} aria-label="Menú">☰ Menú</button>
        {children}
      </div>
    </div>
  );
}

/** Carga de logotipo: convierte la imagen a data URL (sirve en cualquier hosting sin almacenamiento extra). */
export function LogoInput({ name = "logo", defaultValue }: { name?: string; defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [err, setErr] = useState("");
  async function onFile(file: File | undefined) {
    setErr("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setErr("El archivo debe ser una imagen.");
    const img = await createImageBitmap(file);
    const size = 256;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, size / Math.max(img.width, img.height));
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    setValue(canvas.toDataURL("image/png"));
  }
  return (
    <div className="row">
      {value ? <img src={value} alt="Logotipo" style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", border: "1px solid #ddd" }} /> : <span className="muted small">Sin logotipo</span>}
      <input type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} style={{ maxWidth: 240 }} />
      {value && <button type="button" className="btn ghost sm" onClick={() => setValue("")}>Quitar</button>}
      <input type="hidden" name={name} value={value} />
      {err && <span className="small" style={{ color: "var(--bad)" }}>{err}</span>}
    </div>
  );
}

export function PrintButton() {
  return <button type="button" className="btn dark" onClick={() => window.print()}>⎙ Imprimir / guardar PDF</button>;
}
