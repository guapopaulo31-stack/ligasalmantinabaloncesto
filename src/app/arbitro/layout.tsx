import Link from "next/link";
import { requireReferee } from "@/lib/auth";
import { getLeague } from "@/lib/league";
import { logoutAction } from "../actions/auth";

export const dynamic = "force-dynamic";

export default async function RefereeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireReferee();
  const league = await getLeague();
  return (
    <>
      <header className="ref-header">
        <div className="container bar">
          <Link href="/arbitro" className="brand" style={{ fontSize: "1rem" }}>
            <span className={`mark ${league.logo ? "has-logo" : ""}`} style={{ width: 32, height: 32 }}>{league.logo ? <img src={league.logo} alt="" /> : "🏀"}</span>
            <span>Árbitros<span style={{ display: "block", fontFamily: "var(--font-body)", fontSize: "0.72rem", color: "#a9a9b3", textTransform: "none", letterSpacing: 0 }}>{user.name}</span></span>
          </Link>
          <div className="row" style={{ gap: 6 }}>
            {user.role === "ADMIN" && <Link href="/admin" className="btn ghost sm" style={{ color: "#fff", borderColor: "#333" }}>Admin</Link>}
            <form action={logoutAction}><button className="btn ghost sm" style={{ color: "#fff", borderColor: "#333" }}>Salir</button></form>
          </div>
        </div>
      </header>
      <main className="ref-main">{children}</main>
    </>
  );
}
