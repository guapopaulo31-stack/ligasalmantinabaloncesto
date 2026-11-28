/** Firma y verificación de la sesión (compatible con middleware Edge). */
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "liga_session";
export const SESSION_HOURS = 12;

export interface SessionPayload {
  uid: string;
  role: string;
  name: string;
}

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET no está configurado");
  }
  return new TextEncoder().encode(secret || "dev-secret-solo-para-desarrollo-local");
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (typeof payload.uid !== "string" || typeof payload.role !== "string") return null;
    return { uid: payload.uid, role: payload.role, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}
