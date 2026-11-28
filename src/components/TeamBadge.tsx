import Link from "next/link";

type T = { id?: string; name: string; shortName?: string | null; logo?: string | null; color?: string | null };

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function TeamLogo({ team, size = 32 }: { team: T; size?: number }) {
  return (
    <span className="logo" style={{ width: size, height: size, background: team.color || undefined, fontSize: size * 0.4 }}>
      {team.logo ? <img src={team.logo} alt={team.name} /> : initials(team.shortName || team.name)}
    </span>
  );
}

export function TeamBadge({
  team, size = 32, href, bold, short,
}: { team: T; size?: number; href?: string; bold?: boolean; short?: boolean }) {
  const body = (
    <span className="team">
      <TeamLogo team={team} size={size} />
      <span className="team-name" style={bold ? { fontWeight: 800 } : undefined}>
        {short && team.shortName ? team.shortName : team.name}
      </span>
    </span>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
