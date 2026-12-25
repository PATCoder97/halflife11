export type MatchSide = "A" | "B";

export function validateBalancedMatch(teamA: string[], teamB: string[]) {
  if (teamA.length === 0 || teamA.length !== teamB.length) {
    throw new Error("Hai đội phải có số người bằng nhau và ít nhất 1 người mỗi đội");
  }

  const allPlayers = [...teamA, ...teamB];
  if (new Set(allPlayers).size !== allPlayers.length || allPlayers.some((id) => !id)) {
    throw new Error("Một người chỉ được chọn một lần trong mỗi trận");
  }
}

export function hasBalancedTeams(players: { team: MatchSide }[]) {
  const teamSize = players.filter((player) => player.team === "A").length;
  return teamSize > 0 && teamSize * 2 === players.length;
}

export function isCompletedMatch(players: { team: MatchSide; result: string | null }[]) {
  return hasBalancedTeams(players) && players.every((player) => player.result !== null);
}

export function resultForTeam(team: MatchSide, winner: MatchSide) {
  return team === winner ? ("WIN" as const) : ("LOSS" as const);
}
