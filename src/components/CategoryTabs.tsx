import Link from "next/link";

/** Pestañas de fuerzas. Conserva los demás parámetros de la URL. */
export function CategoryTabs({ categories, current, basePath, params = {}, allLabel }: {
  categories: { id: string; name: string }[];
  current?: string | null;
  basePath: string;
  params?: Record<string, string | undefined>;
  allLabel?: string;
}) {
  const href = (id?: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "fuerza" && k !== "ok" && k !== "error") q.set(k, v);
    if (id) q.set("fuerza", id);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <div className="tabs cat-tabs" role="tablist">
      {allLabel && <Link href={href()} scroll={false} className={!current ? "active" : ""}>{allLabel}</Link>}
      {categories.map((c) => <Link key={c.id} href={href(c.id)} scroll={false} className={current === c.id ? "active" : ""}>{c.name}</Link>)}
    </div>
  );
}

export function CategoryBadge({ name }: { name?: string | null }) {
  if (!name) return null;
  return <span className="badge cat">{name}</span>;
}
