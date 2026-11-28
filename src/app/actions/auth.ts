"use server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { checkPassword, createSession, destroySession } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  const user = username ? await prisma.user.findUnique({ where: { username } }) : null;
  const ok = user && user.active && (await checkPassword(password, user.passwordHash));
  if (!user || !ok) {
    redirect(`/login?error=${encodeURIComponent("Usuario o contraseña incorrectos")}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
  }
  await createSession(user);
  await audit({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id, summary: `${user.name} inició sesión` });
  const home = user.role === "ADMIN" ? "/admin" : "/arbitro";
  const safeNext = next.startsWith(user.role === "ADMIN" ? "/" : "/arbitro") && !next.startsWith("//") ? next : home;
  redirect(safeNext);
}

export async function logoutAction() {
  await destroySession();
  redirect("/login?ok=" + encodeURIComponent("Sesión cerrada"));
}
