/** Utilidades de fecha con la zona horaria de la liga (LEAGUE_TZ). */
export const TZ = process.env.LEAGUE_TZ || "America/Mexico_City";

function offsetMs(date: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Convierte "2026-11-28T18:30" (hora local de la liga) a Date UTC */
export function fromLocalInput(value: string, tz = TZ): Date | null {
  if (!value) return null;
  const v = value.length === 10 ? `${value}T00:00` : value;
  const guess = new Date(`${v.slice(0, 16)}:00Z`);
  if (Number.isNaN(guess.getTime())) return null;
  const first = new Date(guess.getTime() - offsetMs(guess, tz));
  return new Date(guess.getTime() - offsetMs(first, tz));
}

function partsOf(date: Date, tz = TZ) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute") };
}

/** Valor para <input type="datetime-local"> */
export function toLocalInput(date: Date | null | undefined, tz = TZ): string {
  if (!date) return "";
  const p = partsOf(date, tz);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

/** Valor para <input type="date"> */
export function toDateInput(date: Date | null | undefined, tz = TZ): string {
  if (!date) return "";
  const p = partsOf(date, tz);
  return `${p.y}-${p.m}-${p.d}`;
}

/** Clave de día "AAAA-MM-DD" en la zona de la liga */
export const dayKey = toDateInput;

export function fmtDate(date: Date | null | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", ...opts,
  }).format(date);
}

export function fmtTime(date: Date | null | undefined) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
}

export function fmtDateTime(date: Date | null | undefined) {
  if (!date) return "—";
  return `${fmtDate(date)} · ${fmtTime(date)}`;
}

export function fmtLongDate(date: Date | null | undefined) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", { timeZone: TZ, dateStyle: "long" }).format(date);
}

export function fmtStamp(date: Date | null | undefined) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-MX", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function monthTitle(year: number, month: number) {
  const d = new Date(Date.UTC(year, month - 1, 15));
  const s = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", month: "long", year: "numeric" }).format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Matriz de semanas (lunes a domingo) con claves de día para un mes */
export function monthGrid(year: number, month: number): { key: string; inMonth: boolean; day: number }[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startOffset = (first.getUTCDay() + 6) % 7; // lunes = 0
  const start = new Date(first.getTime() - startOffset * 86400000);
  const weeks: { key: string; inMonth: boolean; day: number }[][] = [];
  let cur = start;
  for (let w = 0; w < 6; w++) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push({
        key: cur.toISOString().slice(0, 10),
        inMonth: cur.getUTCMonth() === month - 1,
        day: cur.getUTCDate(),
      });
      cur = new Date(cur.getTime() + 86400000);
    }
    weeks.push(week);
    if (cur.getUTCMonth() !== month - 1 && w >= 3) break;
  }
  return weeks;
}

/** Rango UTC [inicio, fin) de un mes en la zona de la liga */
export function monthRange(year: number, month: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = fromLocalInput(`${year}-${pad(month)}-01T00:00`)!;
  const ny = month === 12 ? year + 1 : year;
  const nm = month === 12 ? 1 : month + 1;
  const end = fromLocalInput(`${ny}-${pad(nm)}-01T00:00`)!;
  return { start, end };
}

export function parseMonth(value: string | undefined, fallback: Date) {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  if (m) return { year: Number(m[1]), month: Number(m[2]) };
  const p = toDateInput(fallback).split("-");
  return { year: Number(p[0]), month: Number(p[1]) };
}

export function shiftMonth(year: number, month: number, delta: number) {
  const total = year * 12 + (month - 1) + delta;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}`;
}
