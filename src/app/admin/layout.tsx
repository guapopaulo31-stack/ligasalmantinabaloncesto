import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentSeason, getLeague } from "@/lib/league";
import { AdminShell, NavLink } from "@/components/ClientBits";
import { logoutAction } from "../actions/auth";

export const dynamic = "force-dynamic";

const NAV: { group: string; items: { href: string; label: string; ico: string; exact?: boolean; badge?: "pending" }[] }[] = [
  { group: "General", items: [{ href: "/admin", label: "Dashboard", ico: "▦", exact: true }] },
  {
    group: "Competencia",
    items: [
      { href: "/admin/equipos", label: "Equipos y jugadores", ico: "◉" },
      { href: "/admin/partidos", label: "Partidos", ico: "⚑" },
      { href: "/admin/calendario", label: "Calendario", ico: "▤" },
      { href: "/admin/resultados", label: "Resultados", ico: "✓", badge: "pending" },
    ],
  },
  {
    group: "Control de la liga",
    items: [
      { href: "/admin/temporadas", label: "Temporadas y jornadas", ico: "◷" },
      { href: "/admin/estadisticas", label: "Estadísticas", ico: "▲" },
      { href: "/admin/reportes", label: "Reportes", ico: "⎙" },
      { href: "/admin/historial", label: "Historial de cambios", ico: "↺" },
    ],
  },
  {
    group: "Configuración",
    items: [
      { href: "/admin/usuarios", label: "Usuarios y árbitros", ico: "☺" },
      { href: "/admin/canchas", label: "Canchas", ico: "⌂" },
      { href: "/admin/configuracion", label: "Datos de la liga", ico: "⚙" },
    ],
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [league, season] = await Promise.all([getLeague(), getCurrentSeason()]);
  const pending = await prisma.match.count({ where: { validation: "PENDING" } });

  const sidebar = (
    <>
      <Link href="/admin" className="brand">
        <span className={`mark ${league.logo ? "has-logo" : ""}`}>{league.logo ? <img src={league.logo} alt="" /> : "🏀"}</span>
        <span>{league.shortName}<span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: "0.72rem", color: "#8a8a96", textTransform: "none", letterSpacing: 0 }}>Panel de administración</span></span>
      </Link>
      <nav>
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="group">{g.group}</div>
            {g.items.map((it) => (
              <NavLink key={it.href} href={it.href} exact={it.exact} className="item">
                <span className="ico">{it.ico}</span>{it.label}
                {it.badge === "pending" && pending > 0 && <span className="count">{pending}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="foot">
        <div style={{ color: "#fff", fontWeight: 600 }}>{user.name}</div>
        <div className="small" style={{ color: "#8a8a96" }}>Administrador</div>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          <Link href="/" className="btn ghost sm" style={{ color: "#fff", borderColor: "#333" }} target="_blank">Ver sitio público ↗</Link>
          <form action={logoutAction}><button className="btn ghost sm" style={{ color: "#fff", borderColor: "#333" }}>Salir</button></form>
        </div>
      </div>
    </>
  );

  return (
    <AdminShell sidebar={sidebar}>
      <header className="topbar">
        <div className="title">{league.name}</div>
        <div className="row small" style={{ gap: 8 }}>
          {season && <span className="badge accent">{season.name}</span>}
          {pending > 0 && <Link href="/admin/resultados" className="badge PENDING">{pending} por validar</Link>}
        </div>
      </header>
      <div className="admin-content">{children}</div>
    </AdminShell>
  );
}
