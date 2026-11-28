import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "../actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { getLeague } from "@/lib/league";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/ClientBits";

export const metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/arbitro");
  const league = await getLeague();
  return (
    <div className="login-wrap">
      <div className="card login-card stack">
        <div className="brand" style={{ color: "var(--text)" }}>
          <span className={`mark ${league.logo ? "has-logo" : ""}`}>{league.logo ? <img src={league.logo} alt="" /> : "🏀"}</span>
          {league.name}
        </div>
        <div>
          <h2 style={{ marginBottom: 4 }}>Iniciar sesión</h2>
          <p className="muted small">Acceso para administradores y árbitros.</p>
        </div>
        <Flash params={params} />
        <form action={loginAction} className="form">
          <input type="hidden" name="next" value={params.next ?? ""} />
          <div className="field">
            <label htmlFor="username">Usuario</label>
            <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" required />
          </div>
          <div className="field">
            <label htmlFor="password">Contraseña</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <SubmitButton className="btn lg block" pendingText="Entrando…">Entrar</SubmitButton>
        </form>
        <Link href="/" className="small muted center">← Volver a la página pública</Link>
      </div>
    </div>
  );
}
