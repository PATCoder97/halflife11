import { Crosshair, Radio, Swords } from "lucide-react";
import { getServerSession } from "next-auth";
import Link from "next/link";

import { GameSessionForm } from "@/components/game-session-form";
import { ManualMatchTeams } from "@/components/manual-match-teams";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VersusBadge } from "@/components/versus-badge";
import { authOptions, isAdminEmail } from "@/lib/auth";
import { isCompletedMatch } from "@/lib/match-validation";
import { prisma } from "@/lib/prisma";

import {
  closeCurrentSession,
  createManualMatch,
  deletePendingMatch,
  updateManualMatch,
  updateMatchResult,
} from "../actions";

export const dynamic = "force-dynamic";

const inputClass =
  "hud-corners min-h-11 w-full border border-cream/15 bg-field/35 px-4 text-sm text-cream outline-none transition placeholder:text-concrete/50 focus:border-leaf focus:ring-1 focus:ring-leaf/30";

const tinyButton =
  "min-h-8 border-cream/15 bg-transparent px-3 py-1 text-[9px] text-concrete shadow-none hover:border-leaf hover:bg-leaf/10 hover:text-leaf";

export default async function SessionManagementPage() {
  const authSession = await getServerSession(authOptions);
  if (!isAdminEmail(authSession?.user?.email)) {
    return (
      <Card className="mx-auto max-w-xl py-14 text-center">
        <Badge>Restricted</Badge>
        <h1 className="mt-4 font-serif text-4xl font-black">Khu vực quản trị</h1>
        <p className="mt-3 text-concrete">Chỉ quản trị viên được quản lý kỳ bắn.</p>
        <Link href="/login" data-paper-button="primary" className="hud-corners mt-7 inline-flex border border-leaf bg-leaf px-6 py-3 text-xs font-black uppercase tracking-wider text-ink">Đăng nhập</Link>
      </Card>
    );
  }

  const [players, weapons, currentSession] = await Promise.all([
    prisma.player.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.weapon.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.gameSession.findFirst({
      where: { isCurrent: true },
      include: {
        players: { include: { player: true } },
        weapons: { include: { weapon: true } },
        matches: {
          orderBy: { sequence: "asc" },
          include: {
            weapon: true,
            matchPlayers: {
              include: { player: true },
              orderBy: [{ team: "asc" }, { player: { name: "asc" } }],
            },
          },
        },
      },
    }),
  ]);
  const completedMatches = currentSession?.matches.filter(
    (match) => isCompletedMatch(match.matchPlayers),
  ).length ?? 0;
  const sessionPlayers = currentSession?.players
    .map((item) => item.player)
    .sort((left, right) => left.name.localeCompare(right.name, "vi")) ?? [];
  const sessionWeapons = currentSession?.weapons
    .map((item) => item.weapon)
    .sort((left, right) => left.name.localeCompare(right.name, "vi")) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <Badge>Shooting period control</Badge>
        <h1 className="mt-4 font-serif text-6xl font-bold uppercase leading-none">Kỳ bắn</h1>
        <p className="mt-2 text-xs uppercase tracking-[0.18em] text-concrete">Tạo lịch // khóa đội hình // nhập kết quả</p>
      </div>

      <Card className={currentSession ? "border-leaf/40" : "border-rust/30"}>
        <div className="flex items-center gap-3">
          <Radio className={`h-6 w-6 ${currentSession ? "animate-pulse text-leaf" : "text-rust"}`} />
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-leaf">Mission setup</p>
            <h2 className="font-serif text-3xl font-bold uppercase">Tạo kỳ bắn mới</h2>
          </div>
        </div>

        <div className="mt-6 grid gap-7 xl:grid-cols-[1.2fr_.8fr]">
          <GameSessionForm players={players} weapons={weapons} inputClass={inputClass} />

          <div className="space-y-5">
            {currentSession ? (
              <div className="hud-corners border border-leaf/20 border-l-2 border-l-leaf bg-leaf/5 p-5">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-leaf">Active now</p>
                <p className="mt-1 font-serif text-3xl font-bold">{currentSession.name}</p>
                <div className="mt-4 grid grid-cols-2 gap-px bg-cream/10">
                  {[
                    ["Tiến độ", `${completedMatches}/${currentSession.plannedMatchCount}`],
                    ["Người", String(currentSession.players.length)],
                    ["Súng", String(currentSession.weapons.length)],
                    ["Trạng thái", completedMatches === currentSession.plannedMatchCount ? "Hoàn tất" : "Đang bắn"],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-panel p-3">
                      <p className="text-[8px] uppercase tracking-wider text-concrete">{label}</p>
                      <p className="mt-1 font-bold text-leaf">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/sessions/${currentSession.id}`} data-paper-button="secondary" className="hud-corners border border-leaf/40 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-leaf">Public view</Link>
                  <Link href="/history" data-paper-button="secondary" className="hud-corners border border-cream/15 px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-concrete">Lịch sử</Link>
                  <form action={closeCurrentSession}>
                    <Button className="min-h-8 border-rust bg-rust px-3 py-1 text-[9px]">Đóng kỳ bắn</Button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="hud-corners border border-rust/20 border-l-2 border-l-rust bg-rust/5 p-5 text-sm text-concrete">Không có kỳ bắn đang hoạt động.</div>
            )}
            <Card className="bg-recess/20 p-5 sm:p-5">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-leaf">Kho tài nguyên hiện tại</p>
              <p className="mt-3 font-serif text-4xl font-bold">{players.length} <span className="text-lg text-concrete">người</span></p>
              <p className="mt-1 font-serif text-4xl font-bold">{weapons.length} <span className="text-lg text-concrete">súng</span></p>
              <Link href="/admin" className="mt-4 inline-block text-[9px] font-black uppercase tracking-wider text-leaf hover:text-cream">Quản lý người và súng →</Link>
            </Card>
          </div>
        </div>
      </Card>

      {currentSession && (
        <Card>
          <div className="flex items-center gap-3">
            <Crosshair className="h-6 w-6 text-leaf" />
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.24em] text-leaf">Manual encounter</p>
              <h2 className="font-serif text-3xl font-bold uppercase">Tạo trận thủ công</h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-concrete">Chọn hai đội bằng quân, mỗi người chỉ xuất hiện một lần. Trận mới sẽ được thêm vào cuối kỳ bắn hiện tại.</p>
          <form action={createManualMatch} className="mt-5 space-y-5">
            <input type="hidden" name="gameSessionId" value={currentSession.id} />
            <ManualMatchTeams
              key={currentSession.id}
              players={sessionPlayers}
              initialTeamSize={currentSession.matches[0]?.matchPlayers.filter((player) => player.team === "A").length}
              inputClass={inputClass}
            />
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="space-y-2 text-[10px] font-bold uppercase tracking-wider text-concrete">
                Súng sử dụng
                <select name="weaponId" defaultValue={sessionWeapons[0]?.id} className={inputClass} required>
                  {sessionWeapons.map((weapon) => <option key={weapon.id} value={weapon.id}>{weapon.name}</option>)}
                </select>
              </label>
              <Button type="submit" className="w-full sm:w-auto">Thêm trận thủ công</Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <Swords className="h-6 w-6 text-leaf" />
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.24em] text-leaf">Generated match terminal</p>
              <h2 className="font-serif text-3xl font-bold uppercase">{currentSession?.name ?? "No active period"}</h2>
            </div>
          </div>
          {currentSession && <span className="text-[10px] font-bold uppercase tracking-wider text-concrete">{completedMatches}/{currentSession.plannedMatchCount} trận đã chốt</span>}
        </div>

        {currentSession ? (
          <div className="mt-6 space-y-3">
            {currentSession.matches.map((match) => {
              const teamA = match.matchPlayers.filter((item) => item.team === "A");
              const teamB = match.matchPlayers.filter((item) => item.team === "B");
              const winner = teamA[0]?.result === "WIN" ? "A" : teamB[0]?.result === "WIN" ? "B" : null;
              return (
                <div key={match.id} className={`hud-corners grid gap-4 border p-4 lg:grid-cols-[9.5rem_minmax(0,1fr)_9.5rem] lg:items-center ${winner ? "border-cream/10 bg-recess/20" : "border-leaf/30 bg-leaf/5"}`}>
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-concrete">Encounter {String(match.sequence).padStart(2, "0")}</p>
                    <p className="mt-1 flex items-center gap-2 font-bold text-leaf"><Crosshair className="h-4 w-4" />{match.weapon?.name ?? "Chưa gán súng"}</p>
                    <p className={`mt-1 text-[8px] font-black uppercase tracking-widest ${winner ? "text-concrete" : "text-rust"}`}>{winner ? `${winner === "A" ? "Terrorists" : "Counter-Terrorists"} thắng` : "Chờ kết quả"}</p>
                  </div>
                  <div className="matchup">
                    <div className={`matchup__team matchup__team--left hud-corners border border-l-2 p-3 ${winner === "A" ? "matchup__team--winner-left border-leaf/20 border-l-leaf text-leaf" : "border-cream/10 border-l-cream/20 bg-recess/20"}`}>
                      <p className="text-[8px] font-black uppercase tracking-wider text-concrete">Terrorists</p>
                      <p className="mt-1 font-bold">{teamA.map((item) => item.player.name).join(" + ")}</p>
                    </div>
                    <VersusBadge />
                    <div className={`matchup__team matchup__team--right hud-corners border border-l-2 p-3 ${winner === "B" ? "matchup__team--winner-right border-leaf/20 border-l-leaf text-leaf" : "border-cream/10 border-l-cream/20 bg-recess/20"}`}>
                      <p className="text-[8px] font-black uppercase tracking-wider text-concrete">Counter-Terrorists</p>
                      <p className="mt-1 font-bold">{teamB.map((item) => item.player.name).join(" + ")}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 lg:flex-col">
                    {(["A", "B"] as const).map((team) => (
                      <form key={team} action={updateMatchResult} className="min-w-0 flex-1 lg:w-full">
                        <input type="hidden" name="matchId" value={match.id} />
                        <input type="hidden" name="winner" value={team} />
                        <Button className={winner === team ? "min-h-8 w-full bg-leaf px-3 py-1 text-[9px]" : `${tinyButton} w-full`}>
                          {team === "A" ? "T thắng" : "CT thắng"}
                        </Button>
                      </form>
                    ))}
                  </div>
                  {!winner && (
                    <details className="border-t border-cream/10 pt-3 lg:col-span-3">
                      <summary className="cursor-pointer text-[9px] font-black uppercase tracking-[0.18em] text-concrete hover:text-leaf">Sửa hoặc xóa trận</summary>
                      <form action={updateManualMatch} className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
                        <input type="hidden" name="matchId" value={match.id} />
                        {teamA.map((member, index) => (
                          <label key={member.id} className="space-y-2 text-[9px] font-bold uppercase tracking-wider text-concrete">
                            T {index + 1}
                            <select name="teamAPlayerIds" defaultValue={member.playerId} className={inputClass} required>
                              {sessionPlayers.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
                            </select>
                          </label>
                        ))}
                        {teamB.map((member, index) => (
                          <label key={member.id} className="space-y-2 text-[9px] font-bold uppercase tracking-wider text-concrete">
                            CT {index + 1}
                            <select name="teamBPlayerIds" defaultValue={member.playerId} className={inputClass} required>
                              {sessionPlayers.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
                            </select>
                          </label>
                        ))}
                        <label className="space-y-2 text-[9px] font-bold uppercase tracking-wider text-concrete">
                          Súng
                          <select name="weaponId" defaultValue={match.weaponId ?? undefined} className={inputClass} required>
                            {sessionWeapons.map((weapon) => <option key={weapon.id} value={weapon.id}>{weapon.name}</option>)}
                          </select>
                        </label>
                        <div className="flex gap-2 md:col-span-2 lg:col-span-5">
                          <Button type="submit" className="min-h-9 px-4 py-2 text-[9px]">Lưu thay đổi</Button>
                        </div>
                      </form>
                      <form action={deletePendingMatch} className="mt-2">
                        <input type="hidden" name="matchId" value={match.id} />
                        <ConfirmSubmitButton
                          type="submit"
                          message={`Xóa trận ${match.sequence}? Thao tác này không thể hoàn tác.`}
                          className="min-h-9 border-rust bg-rust px-4 py-2 text-[9px]"
                        >
                          Xóa trận
                        </ConfirmSubmitButton>
                      </form>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="hud-corners mt-6 border border-rust/20 border-l-2 border-l-rust bg-rust/5 p-5 font-bold text-concrete">Tạo hoặc kích hoạt một kỳ bắn để xem lịch đấu.</p>
        )}
      </Card>
    </div>
  );
}
