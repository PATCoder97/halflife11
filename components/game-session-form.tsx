"use client";

import { Crosshair } from "lucide-react";
import { useState } from "react";

import { createGameSession } from "@/app/admin/actions";
import { PerfectScroll } from "@/components/perfect-scroll";
import { Button } from "@/components/ui/button";

type Option = { id: string; name: string };

export function GameSessionForm({
  players,
  weapons,
  inputClass,
}: {
  players: Option[];
  weapons: Option[];
  inputClass: string;
}) {
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const teamSize = Math.floor(selectedPlayerIds.length / 2);
  const hasBye = selectedPlayerIds.length % 2 !== 0;

  return (
    <form
      action={async (formData) => {
        await createGameSession(formData);
        setSelectedPlayerIds([]);
      }}
      className="hud-corners space-y-5 border border-cream/10 bg-black/20 p-5"
    >
      <p className="text-sm text-concrete">Chọn người, số trận và kho súng một lần. Hệ thống tự sinh đội hình cân bằng và khóa súng của từng trận.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem] sm:items-end">
        <div className="hud-corners border border-leaf/20 bg-leaf/5 px-4 py-3">
          <p className="text-[9px] font-black uppercase tracking-[0.18em] text-leaf">Tên kỳ bắn tự động</p>
          <p className="mt-1 text-sm text-concrete">Thứ, ngày tháng và giờ phút lúc tạo kỳ.</p>
        </div>
        <label className="space-y-2 text-[10px] font-bold uppercase tracking-wider text-concrete">
          Số trận
          <input name="matchCount" type="number" min="1" max="100" defaultValue="6" className={inputClass} required />
        </label>
      </div>
      <fieldset>
        <legend className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-leaf">Người tham gia // chọn ít nhất 2</legend>
        <PerfectScroll className="max-h-56">
          <div className="grid grid-cols-2 gap-2 pr-3 sm:grid-cols-3">
            {players.map((player) => (
              <label key={player.id} className="hud-corners flex cursor-pointer items-center gap-3 border border-cream/10 bg-panel px-3 py-3 text-sm font-bold hover:border-leaf/50">
                <input
                  type="checkbox"
                  name="playerIds"
                  value={player.id}
                  checked={selectedPlayerIds.includes(player.id)}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setSelectedPlayerIds((ids) =>
                      checked ? [...ids, player.id] : ids.filter((id) => id !== player.id),
                    );
                  }}
                  className="accent-[#ff6a00]"
                />
                <span className="truncate">{player.name}</span>
              </label>
            ))}
          </div>
        </PerfectScroll>
        <p className="mt-2 text-xs text-concrete" aria-live="polite">
          {teamSize > 0
            ? `${selectedPlayerIds.length} người đã chọn · ${teamSize} đấu ${teamSize}${hasBye ? " · 1 người nghỉ luân phiên" : ""}`
            : "Chọn ít nhất 2 người để chia đội."}
        </p>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-[10px] font-black uppercase tracking-[0.2em] text-leaf">Súng được phép // mỗi trận đúng 1 súng</legend>
        <PerfectScroll className="max-h-44">
          <div className="grid grid-cols-2 gap-2 pr-3 sm:grid-cols-3">
            {weapons.map((weapon) => (
              <label key={weapon.id} className="hud-corners flex cursor-pointer items-center gap-3 border border-cream/10 bg-panel px-3 py-3 text-sm font-bold hover:border-leaf/50">
                <input type="checkbox" name="weaponIds" value={weapon.id} className="accent-[#ff6a00]" />
                <Crosshair className="h-4 w-4 shrink-0 text-leaf" />
                <span className="truncate">{weapon.name}</span>
              </label>
            ))}
          </div>
        </PerfectScroll>
      </fieldset>
      <Button type="submit" className="w-full" disabled={teamSize === 0 || weapons.length < 1}>Sinh lịch kỳ bắn</Button>
    </form>
  );
}
