"use client";

import { Fragment, useState } from "react";

import { VersusBadge } from "@/components/versus-badge";

export function ManualMatchTeams({
  players,
  initialTeamSize,
  inputClass,
}: {
  players: { id: string; name: string }[];
  initialTeamSize?: number;
  inputClass: string;
}) {
  const maxTeamSize = Math.floor(players.length / 2);
  const [teamSize, setTeamSize] = useState(initialTeamSize ?? maxTeamSize);

  return (
    <>
      <label className="block max-w-48 space-y-2 text-[10px] font-bold uppercase tracking-wider text-concrete">
        Số người mỗi đội
        <select value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} className={inputClass}>
          {Array.from({ length: maxTeamSize }, (_, index) => (
            <option key={index + 1} value={index + 1}>{index + 1} đấu {index + 1}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
        {(["A", "B"] as const).map((team) => (
          <Fragment key={team}>
            {team === "B" && <VersusBadge />}
            <fieldset className="hud-corners space-y-3 border border-cream/10 bg-recess/20 p-4">
              <legend className="px-2 text-[9px] font-black uppercase tracking-[0.2em] text-leaf">
                {team === "A" ? "Terrorists" : "Counter-Terrorists"}
              </legend>
              {Array.from({ length: teamSize }, (_, index) => (
                <select
                  key={index}
                  name={`team${team}PlayerIds`}
                  aria-label={`${team === "A" ? "T" : "CT"} ${index + 1}`}
                  defaultValue={players[index * 2 + (team === "A" ? 0 : 1)]?.id}
                  className={inputClass}
                  required
                >
                  {players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
                </select>
              ))}
            </fieldset>
          </Fragment>
        ))}
      </div>
    </>
  );
}
