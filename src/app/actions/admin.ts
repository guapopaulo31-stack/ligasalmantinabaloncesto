"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { bool, diff, fail, ok, optStr, str } from "@/lib/forms";
import { getLeague } from "@/lib/league";
import { SPORTS } from "@/lib/sports";

// ---------- Canchas ----------
export async function saveVenue(fd: FormData) {
  const user = await requireAdmin();
  const league = await getLeague();
  const id = optStr(fd, "id");
  const name = str(fd, "name");
  if (!name) fail("/admin/canchas", "El nombre de la cancha es obligatorio.");
  const data = { name, address: optStr(fd, "address") };
  if (id) {
    const before = await prisma.venue.findUniqueOrThrow({ where: { id } });
    await prisma.venue.update({ where: { id }, data });
    await audit({ userId: user.id, action: "UPDATE", entity: "Venue", entityId: id, summary: `Editó la cancha ${name}`, details: diff(before, data) });
  } else {
    const v = await prisma.venue.create({ data: { ...data, leagueId: league.id } });
    await audit({ userId: user.id, action: "CREATE", entity: "Venue", entityId: v.id, summary: `Registró la cancha ${name}` });
  }
  revalidatePath("/", "layout");
  ok("/admin/canchas", "Cancha guardada.");
}

export async function deleteVenue(id: string) {
  const user = await requireAdmin();
  const v = await prisma.venue.findUniqueOrThrow({ where: { id } });
  await prisma.venue.delete({ where: { id } });
  await audit({ userId: user.id, action: "DELETE", entity: "Venue", entityId: id, summary: `Eliminó la cancha ${v.name}` });
  revalidatePath("/", "layout");
  ok("/admin/canchas", "Cancha eliminada. Los partidos que la usaban quedaron sin cancha asignada.");
}

// ---------- Usuarios ----------
export async function saveUser(fd: FormData) {
  const admin = await requireAdmin();
  const id = optStr(fd, "id");
  const back = id ? `/admin/usuarios?edit=${id}` : "/admin/usuarios";
  const name = str(fd, "name");
  const username = str(fd, "username").toLowerCase();
  const password = str(fd, "password");
  const role = str(fd, "role") === "ADMIN" ? "ADMIN" : "REFEREE";
  if (name.length < 2) fail(back, "El nombre es obligatorio.");
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) fail(back, "Usuario: 3 a 30 caracteres (letras, números, punto, guion).");
  if (!id && password.length < 6) fail(back, "La contraseña debe tener al menos 6 caracteres.");
  if (id && password && password.length < 6) fail(back, "La nueva contraseña debe tener al menos 6 caracteres.");
  const taken = await prisma.user.findFirst({ where: { username, ...(id ? { NOT: { id } } : {}) } });
  if (taken) fail(back, `El usuario "${username}" ya existe.`);
  const data = { name, username, role, phone: optStr(fd, "phone"), email: optStr(fd, "email") };
  if (id) {
    if (id === admin.id && role !== "ADMIN") fail(back, "No puedes quitarte el rol de administrador.");
    const before = await prisma.user.findUniqueOrThrow({ where: { id } });
    await prisma.user.update({ where: { id }, data: { ...data, ...(password ? { passwordHash: await hashPassword(password) } : {}) } });
    await audit({ userId: admin.id, action: "UPDATE", entity: "User", entityId: id, summary: `Editó la cuenta de ${name}${password ? " (cambió contraseña)" : ""}`, details: diff(before, data) });
  } else {
    const u = await prisma.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
    await audit({ userId: admin.id, action: "CREATE", entity: "User", entityId: u.id, summary: `Creó la cuenta de ${name} (${role === "ADMIN" ? "administrador" : "árbitro"})` });
  }
  revalidatePath("/admin", "layout");
  ok("/admin/usuarios", "Cuenta guardada.");
}

export async function toggleUser(id: string) {
  const admin = await requireAdmin();
  if (id === admin.id) fail("/admin/usuarios", "No puedes desactivar tu propia cuenta.");
  const u = await prisma.user.findUniqueOrThrow({ where: { id } });
  await prisma.user.update({ where: { id }, data: { active: !u.active } });
  await audit({ userId: admin.id, action: "UPDATE", entity: "User", entityId: id, summary: `${u.active ? "Desactivó" : "Activó"} la cuenta de ${u.name}` });
  revalidatePath("/admin", "layout");
  ok("/admin/usuarios", u.active ? "Cuenta desactivada: ya no podrá iniciar sesión." : "Cuenta activada.");
}

// ---------- Configuración de la liga ----------
export async function saveLeague(fd: FormData) {
  const user = await requireAdmin();
  const league = await getLeague();
  const name = str(fd, "name");
  if (!name) fail("/admin/configuracion", "El nombre de la liga es obligatorio.");
  const sport = str(fd, "sport");
  const color = str(fd, "primaryColor");
  const data = {
    name,
    shortName: str(fd, "shortName") || name.slice(0, 4).toUpperCase(),
    description: optStr(fd, "description"),
    logo: optStr(fd, "logo"),
    primaryColor: /^#[0-9a-fA-F]{6}$/.test(color) ? color : league.primaryColor,
    sport: SPORTS[sport] ? sport : league.sport,
  };
  await prisma.league.update({ where: { id: league.id }, data });
  const d = diff(league, data);
  if (d.logo) d.logo = { antes: league.logo ? "(imagen)" : null, despues: data.logo ? "(imagen nueva)" : null };
  await audit({ userId: user.id, action: "UPDATE", entity: "League", entityId: league.id, summary: "Actualizó la configuración de la liga", details: d });
  revalidatePath("/", "layout");
  ok("/admin/configuracion", "Configuración guardada.");
}

