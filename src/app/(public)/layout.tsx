import Link from "next/link";
import { getCurrentSeason, getLeague } from "@/lib/league";
import { PublicNav } from "@/components/ClientBits";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [league, season] = await Promise.all([getLeague(), getCurrentSeason()]);
  return (
    <>
      <header className="pub-header">
        <div className="container bar">
          <Link href="/" className="brand">
            <span className={`mark ${league.logo ? "has-logo" : ""}`}>{league.logo ? <img src={league.logo} alt="" /> : "🏀"}</span>
            <span>{league.shortName}<span className="muted small" style={{ display: "block", fontFamily: "var(--font-body)", textTransform: "none", letterSpacing: 0, color: "#a9a9b3" }}>{season?.name}</span></span>
          </Link>
          <PublicNav
            links={[
              { href: "/", label: "Inicio", exact: true },
              { href: "/posiciones", label: "Posiciones" },
              { href: "/resultados", label: "Resultados" },
              { href: "/calendario", label: "Calendario" },
              { href: "/equipos", label: "Equipos" },
            ]}
          />
        </div>
      </header>
      <main>{children}</main>
      <footer className="pub-footer">
        <div className="container access-box">
          <div>
            <b>Acceso para árbitros y administración</b>
            <span>Registro de resultados y gestión de la liga.</span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Link href="/login" className="btn">Entrar como árbitro</Link>
            <Link href="/login" className="btn ghost">Entrar como administrador</Link>
          </div>
        </div>
        <div className="container row between">
          <span>© {new Date().getFullYear()} {league.name}</span>
          <span>Resultados oficiales validados por la administración de la liga.</span>
        </div>
      </footer>
    </>
  );
}
