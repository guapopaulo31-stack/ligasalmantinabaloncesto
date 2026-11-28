"use client";
import { useState } from "react";
import type { SportDefinition } from "@/lib/sports/types";

type T = { id: string; name: string; shortName?: string | null; logo?: string | null; color?: string | null };

function Logo({ team }: { team: T }) {
  const initials = (team.shortName || team.name).split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span className="logo" style={{ width: 34, height: 34, background: team.color || undefined, fontSize: 13 }}>
      {team.logo ? <img src={team.logo} alt="" /> : initials}
    </span>
  );
}

function ScoreBox({ team, name, value, onChange, sport, label }: {
  team: T; name: string; value: string; onChange: (v: string) => void; sport: SportDefinition; label: string;
}) {
  const n = Number(value || 0);
  const steps = sport.key === "basketball" ? [1, 2, 3] : [1];
  return (
    <div className="score-box">
      <div className="small muted" style={{ fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
      <div className="team" style={{ justifyContent: "center", margin: "6px 0 8px" }}><Logo team={team} /><span className="team-name">{team.name}</span></div>
      <input name={name} type="number" inputMode="numeric" min={0} max={sport.maxScore} value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" aria-label={`${sport.scoreLabel} de ${team.name}`} />
      <div className="stepper">
        <button type="button" onClick={() => onChange(String(Math.max(0, n - 1)))}>−1</button>
        {steps.map((s) => <button key={s} type="button" onClick={() => onChange(String(Math.min(sport.maxScore, n + s)))}>+{s}</button>)}
      </div>
    </div>
  );
}

/** Campos para registrar un partido: situación especial, marcador, equipo ausente, observaciones. */
export function ResultFields({ home, away, sport, defaults, hideConfirm }: {
  home: T; away: T; sport: SportDefinition; hideConfirm?: boolean;
  defaults?: { situation?: string; homeScore?: number | null; awayScore?: number | null; absentSide?: string | null; notes?: string | null };
}) {
  const [situation, setSituation] = useState(defaults?.situation || "BOTH");
  const [hs, setHs] = useState(defaults?.homeScore != null ? String(defaults.homeScore) : "");
  const [as, setAs] = useState(defaults?.awayScore != null ? String(defaults.awayScore) : "");
  const [absent, setAbsent] = useState(defaults?.absentSide ?? "");

  const options = [
    { v: "BOTH", label: "Ambos equipos se presentaron", ico: "✅" },
    { v: "ONE_ABSENT", label: "Un equipo no se presentó", ico: "🚫" },
    { v: "NONE", label: "Ninguno de los equipos se presentó", ico: "⛔" },
    { v: "SUSPENDED", label: "El partido fue suspendido", ico: "⏸" },
  ];
  const hsN = Number(hs), asN = Number(as);
  const showScores = situation === "BOTH" || situation === "SUSPENDED";
  const winner = situation === "BOTH" && hs !== "" && as !== "" ? (hsN > asN ? home.name : asN > hsN ? away.name : sport.allowDraw ? "Empate" : null) : null;

  return (
    <div className="stack">
      <div>
        <div className="label-text" style={{ marginBottom: 8 }}>¿Qué sucedió en el partido?</div>
        <div className="choice-grid">
          {options.map((o) => (
            <label key={o.v} className="choice">
              <input type="radio" name="situation" value={o.v} checked={situation === o.v} onChange={() => setSituation(o.v)} />
              <span><span style={{ fontSize: "1.2rem" }}>{o.ico}</span>{o.label}</span>
            </label>
          ))}
        </div>
      </div>

      {situation === "ONE_ABSENT" && (
        <div>
          <div className="label-text" style={{ marginBottom: 8 }}>¿Qué equipo no se presentó?</div>
          <div className="choice-grid">
            <label className="choice"><input type="radio" name="absentSide" value="home" checked={absent === "home"} onChange={() => setAbsent("home")} required /><span><Logo team={home} />{home.name} (local)</span></label>
            <label className="choice"><input type="radio" name="absentSide" value="away" checked={absent === "away"} onChange={() => setAbsent("away")} /><span><Logo team={away} />{away.name} (visitante)</span></label>
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>Se asigna marcador por no presentación ({sport.name}: {sport.key === "basketball" ? "20-0" : "por reglamento"}) a favor del equipo presente.</p>
        </div>
      )}

      {situation === "NONE" && <div className="alert warn small">Ambos equipos recibirán derrota por inasistencia y no se registra marcador.</div>}

      {showScores && (
        <div>
          <div className="label-text" style={{ marginBottom: 8 }}>{situation === "SUSPENDED" ? "Marcador al momento de la suspensión (opcional)" : `${sport.scoreLabel} finales`}</div>
          <div className="score-inputs">
            <ScoreBox team={home} name="homeScore" value={hs} onChange={setHs} sport={sport} label="Local" />
            <ScoreBox team={away} name="awayScore" value={as} onChange={setAs} sport={sport} label="Visitante" />
          </div>
          {situation === "BOTH" && hs !== "" && as !== "" && (
            <div className={`alert ${winner ? "ok" : "error"} small`} style={{ marginTop: 10 }}>
              {winner ? <>Resultado final: <b>{winner === "Empate" ? "Empate" : `gana ${winner}`}</b> ({hs} - {as})</> : "En básquetbol no hay empates: revisa el marcador."}
            </div>
          )}
        </div>
      )}

      <div className="field">
        <label htmlFor="notes">Observaciones del partido{situation === "SUSPENDED" ? " * (motivo de la suspensión)" : ""}</label>
        <textarea id="notes" name="notes" defaultValue={defaults?.notes ?? ""} placeholder="Incidencias, expulsiones, motivo de ausencia, etc." required={situation === "SUSPENDED"} />
      </div>

      {!hideConfirm && situation === "BOTH" && (
        <label className="checkbox" style={{ fontWeight: 600 }}>
          <input type="checkbox" name="confirmed" required /> Confirmo que el encuentro se realizó y el marcador es correcto
        </label>
      )}
    </div>
  );
}
