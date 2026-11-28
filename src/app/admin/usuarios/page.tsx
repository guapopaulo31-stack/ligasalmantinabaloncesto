import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveUser, toggleUser } from "@/app/actions/admin";
import { PageHeader } from "@/components/AdminUI";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";
import { ROLE_LABEL } from "@/lib/constants";

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const me = await requireAdmin();
  const users = await prisma.user.findMany({
    include: { _count: { select: { refereedMatches: true, reportedMatches: true } } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const editing = users.find((u) => u.id === sp.edit);
  return (
    <>
      <PageHeader title="Usuarios y árbitros" subtitle="Cada persona tiene su propia cuenta. Los árbitros sólo ven y registran sus partidos asignados." />
      <Flash params={sp} />
      <div className="card stack">
        <h3>{editing ? `Editar cuenta: ${editing.name}` : "Nueva cuenta"}</h3>
        <form action={saveUser} className="form" key={editing?.id ?? "new"}>
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="form-grid">
            <div className="field"><label>Nombre completo *</label><input name="name" type="text" required defaultValue={editing?.name} /></div>
            <div className="field"><label>Usuario *</label><input name="username" type="text" required autoCapitalize="none" defaultValue={editing?.username} /></div>
            <div className="field"><label>{editing ? "Nueva contraseña (dejar vacío para no cambiar)" : "Contraseña *"}</label><input name="password" type="password" minLength={6} required={!editing} autoComplete="new-password" /></div>
            <div className="field"><label>Rol</label><select name="role" defaultValue={editing?.role ?? "REFEREE"}><option value="REFEREE">Árbitro</option><option value="ADMIN">Administrador</option></select></div>
            <div className="field"><label>Teléfono</label><input name="phone" type="tel" defaultValue={editing?.phone ?? ""} /></div>
            <div className="field"><label>Correo</label><input name="email" type="email" defaultValue={editing?.email ?? ""} /></div>
          </div>
          <div className="row"><SubmitButton>{editing ? "Guardar cambios" : "Crear cuenta"}</SubmitButton>{editing && <Link className="btn ghost" href="/admin/usuarios">Cancelar</Link>}</div>
        </form>
      </div>
      <div className="card flush">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Contacto</th><th className="num">Asignados</th><th className="num">Registrados</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="strong">{u.name}{u.id === me.id && <span className="small muted"> (tú)</span>}</td>
                  <td className="small">{u.username}</td>
                  <td><span className={`badge ${u.role === "ADMIN" ? "accent" : "SCHEDULED"}`}>{ROLE_LABEL[u.role]}</span></td>
                  <td className="small">{u.phone ?? ""}<div className="muted">{u.email ?? ""}</div></td>
                  <td className="num">{u._count.refereedMatches}</td>
                  <td className="num">{u._count.reportedMatches}</td>
                  <td>{u.active ? <span className="badge VALIDATED">Activo</span> : <span className="badge CANCELLED">Inactivo</span>}</td>
                  <td className="right nowrap">
                    <Link className="btn ghost sm" href={`/admin/usuarios?edit=${u.id}`}>Editar</Link>{" "}
                    {u.id !== me.id && <form action={toggleUser.bind(null, u.id)} style={{ display: "inline" }}><SubmitButton className="btn ghost sm" pendingText="…" confirm={u.active ? `¿Desactivar la cuenta de ${u.name}?` : undefined}>{u.active ? "Desactivar" : "Activar"}</SubmitButton></form>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
