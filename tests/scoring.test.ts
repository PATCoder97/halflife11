import { describe, expect, it } from "vitest";

import {
  generateBalancedMatches,
  generateDoublesRotations,
  generateShootingSchedule,
} from "@/lib/match-generator";
import { isCompletedMatch, validateBalancedMatch } from "@/lib/match-validation";
import { deriveStandings, type ScoreRow } from "@/lib/scoring";
import { formatShootingPeriodName } from "@/lib/session-name";
import { calculateSettlement } from "@/lib/settlement";
import {
  applyWaterDebts,
  applyWaterPayments,
  validateWaterPayment,
} from "@/lib/water-balance";

const players = ["A", "B", "C", "D"].map((id) => ({ id, name: id }));

function resultRows(matchId: string, winners: string[], losers: string[]): ScoreRow[] {
  return [
    ...winners.map((playerId) => ({ matchId, playerId, result: "WIN" as const })),
    ...losers.map((playerId) => ({ matchId, playerId, result: "LOSS" as const })),
  ];
}

describe("derived scoring", () => {
  it("produces the required three-match acceptance balance and settlement", () => {
    const rows = [
      ...resultRows("m1", ["A", "B"], ["C", "D"]),
      ...resultRows("m2", ["A", "C"], ["B", "D"]),
      ...resultRows("m3", ["A", "D"], ["B", "C"]),
    ];
    const standings = deriveStandings(players, rows);
    const balances = Object.fromEntries(standings.map((item) => [item.playerId, item.points]));
    const settlement = calculateSettlement(
      standings.map((item) => ({ playerId: item.playerId, balance: item.points })),
    );

    expect(balances).toEqual({ A: 3, B: -1, C: -1, D: -1 });
    expect(settlement).toEqual([
      { from: "B", to: "A", amount: 1 },
      { from: "C", to: "A", amount: 1 },
      { from: "D", to: "A", amount: 1 },
    ]);
  });

  it("recomputes an edited match without double counting", () => {
    const originalRows = resultRows("m1", ["A", "B"], ["C", "D"]);
    const editedRows = resultRows("m1", ["C", "D"], ["A", "B"]);

    const before = deriveStandings(players, originalRows);
    const after = deriveStandings(players, editedRows);

    expect(Object.fromEntries(before.map((item) => [item.playerId, item.points]))).toEqual({ A: 1, B: 1, C: -1, D: -1 });
    expect(Object.fromEntries(after.map((item) => [item.playerId, item.points]))).toEqual({ C: 1, D: 1, A: -1, B: -1 });
    expect(after.every((item) => item.matches === 1)).toBe(true);
  });

  it("does not score generated matches that are still pending", () => {
    const standings = deriveStandings(players, [
      { matchId: "pending", playerId: "A", result: null },
      { matchId: "pending", playerId: "B", result: null },
      { matchId: "pending", playerId: "C", result: null },
      { matchId: "pending", playerId: "D", result: null },
    ]);

    expect(standings.every((item) => item.points === 0 && item.matches === 0)).toBe(true);
    expect(calculateSettlement(
      standings.map((item) => ({ playerId: item.playerId, balance: item.points })),
    )).toEqual([]);
  });

  it("generates the three unique doubles rotations", () => {
    expect(generateDoublesRotations(["A", "B", "C", "D"])).toEqual([
      { teamA: ["A", "B"], teamB: ["C", "D"] },
      { teamA: ["A", "C"], teamB: ["B", "D"] },
      { teamA: ["A", "D"], teamB: ["B", "C"] },
    ]);
  });
});

describe("balanced match validation", () => {
  it("accepts nonempty teams of equal size and rejects unequal or empty teams", () => {
    expect(() => validateBalancedMatch(["A"], ["B"])).not.toThrow();
    expect(() => validateBalancedMatch(["A", "B", "C"], ["D", "E", "F"])).not.toThrow();
    expect(() => validateBalancedMatch(["A"], ["B", "C"])).toThrow("Hai đội phải có số người bằng nhau");
    expect(() => validateBalancedMatch([], [])).toThrow("Hai đội phải có số người bằng nhau");
  });

  it("rejects a player selected on both teams", () => {
    expect(() => validateBalancedMatch(["A", "B"], ["A", "D"])).toThrow(
      "Một người chỉ được chọn một lần trong mỗi trận",
    );
  });

  it.each([1, 2, 3, 4])("counts a completed %i-player-per-side match only after all results are set", (teamSize) => {
    const winners = Array.from({ length: teamSize }, () => ({ team: "A" as const, result: "WIN" }));
    const losers = Array.from({ length: teamSize }, () => ({ team: "B" as const, result: "LOSS" }));
    expect(isCompletedMatch([...winners, ...losers])).toBe(true);
    expect(isCompletedMatch([...winners, ...losers.slice(1)])).toBe(false);
    expect(isCompletedMatch([...winners, ...losers.slice(1), { team: "B", result: null }])).toBe(false);
  });
});

function seededRandom(seed = 123456) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("shooting schedule generator", () => {
  it.each([2, 4, 6, 8, 12])("uses all %i selected players in every match", (playerCount) => {
    const roster = Array.from({ length: playerCount }, (_, index) => String(index));
    const schedule = generateBalancedMatches(roster, 12, seededRandom());

    expect(schedule).toHaveLength(12);
    schedule.forEach(({ teamA, teamB }) => {
      expect(teamA).toHaveLength(playerCount / 2);
      expect(teamB).toHaveLength(playerCount / 2);
      expect(new Set([...teamA, ...teamB])).toEqual(new Set(roster));
    });
  });

  it.each([3, 5, 7])("rotates one bye for %i selected players", (playerCount) => {
    const roster = Array.from({ length: playerCount }, (_, index) => String(index));
    const schedule = generateBalancedMatches(roster, playerCount * 2, seededRandom());

    schedule.forEach(({ teamA, teamB }) => {
      expect(teamA).toHaveLength(Math.floor(playerCount / 2));
      expect(teamB).toHaveLength(Math.floor(playerCount / 2));
      expect(new Set([...teamA, ...teamB]).size).toBe(playerCount - 1);
    });

    const counts = roster.map((playerId) =>
      schedule.filter(({ teamA, teamB }) => teamA.includes(playerId) || teamB.includes(playerId)).length,
    );
    expect(counts).toEqual(roster.map(() => schedule.length - 2));
  });

  it("locks one selected weapon per match and distributes weapons evenly", () => {
    const weapons = ["AK-47", "AWP", "M4A1"];
    const schedule = generateShootingSchedule(
      ["A", "B", "C", "D", "E", "F"],
      weapons,
      11,
      seededRandom(9),
    );

    expect(schedule).toHaveLength(11);
    expect(schedule.every((match) => weapons.includes(match.weaponId))).toBe(true);
    const usage = weapons.map((weaponId) => schedule.filter((match) => match.weaponId === weaponId).length);
    expect(Math.max(...usage) - Math.min(...usage)).toBeLessThanOrEqual(1);
  });

  it("uses all three team rotations before repeating with four players", () => {
    const schedule = generateBalancedMatches(["A", "B", "C", "D"], 3, seededRandom(42));
    const teammatePairs = schedule.flatMap((match) => [
      [...match.teamA].sort().join("+"),
      [...match.teamB].sort().join("+"),
    ]);

    expect(new Set(teammatePairs).size).toBe(6);
  });

  it("does not pin the first player to Alpha", () => {
    const schedule = generateBalancedMatches(["A", "B", "C", "D"], 6, seededRandom(42));
    const alphaCounts = Object.fromEntries(
      ["A", "B", "C", "D"].map((playerId) => [
        playerId,
        schedule.filter((match) => match.teamA.includes(playerId)).length,
      ]),
    );

    expect(alphaCounts).toEqual({ A: 3, B: 3, C: 3, D: 3 });
    expect(schedule.some((match) => match.teamB.includes("A"))).toBe(true);
  });

  it("rejects an empty weapon pool", () => {
    expect(() => generateShootingSchedule(["A", "B", "C", "D"], [], 1)).toThrow(
      "Shooting schedule requires at least one weapon",
    );
  });
});

describe("shooting period name", () => {
  it("uses Vietnamese weekday, date, hour and minute", () => {
    expect(formatShootingPeriodName(new Date("2026-08-19T07:05:00.000Z"))).toBe(
      "Thứ Tư 19/08/2026 - 14:05",
    );
  });
});

describe("water payment ledger", () => {
  it("adds an external debt without changing match-derived points", () => {
    const standings = deriveStandings(players, []);
    const adjusted = applyWaterDebts(standings, [
      { fromPlayerId: "A", toPlayerId: "B", amount: 3 },
    ]);
    const balances = Object.fromEntries(adjusted.map((item) => [item.playerId, item.points]));

    expect(balances).toMatchObject({ A: -3, B: 3, C: 0, D: 0 });
    expect(standings.every((item) => item.points === 0)).toBe(true);
    expect(calculateSettlement(
      adjusted.map((item) => ({ playerId: item.playerId, balance: item.points })),
    )).toEqual([{ from: "A", to: "B", amount: 3 }]);
  });

  it("reduces the debtor and creditor balances without changing match records", () => {
    const standings = deriveStandings(players, [
      ...resultRows("m1", ["B", "C"], ["A", "D"]),
      ...resultRows("m2", ["B", "D"], ["A", "C"]),
      ...resultRows("m3", ["B", "C"], ["A", "D"]),
    ]);
    const adjusted = applyWaterPayments(standings, [
      { fromPlayerId: "A", toPlayerId: "B", amount: 2 },
    ]);
    const balances = Object.fromEntries(adjusted.map((item) => [item.playerId, item.points]));

    expect(balances).toEqual({ B: 1, C: 1, A: -1, D: -1 });
    expect(calculateSettlement(
      adjusted.map((item) => ({ playerId: item.playerId, balance: item.points })),
    )).toHaveLength(2);
    expect(standings.find((item) => item.playerId === "A")?.points).toBe(-3);
  });

  it("rejects paying more than the outstanding balance", () => {
    const standings = [
      { playerId: "A", name: "A", points: -2, wins: 0, losses: 2, matches: 2, winRate: 0 },
      { playerId: "B", name: "B", points: 2, wins: 2, losses: 0, matches: 2, winRate: 100 },
    ];

    expect(() => validateWaterPayment(standings, {
      fromPlayerId: "A",
      toPlayerId: "B",
      amount: 3,
    })).toThrow("Chỉ có thể trả tối đa 2 chai nước");
  });
});
