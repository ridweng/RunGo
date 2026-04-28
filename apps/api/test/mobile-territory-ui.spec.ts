import { canStartRun, conquestSummaryStats, territoryStateFill, territoryStateStroke } from "../../mobile/src/features/territory/territoryUi";

describe("mobile territory UI helpers", () => {
  const teamColors = new Map([["team-2", "#ff0000"]]);

  it("maps territory state to stable colors", () => {
    expect(territoryStateStroke("OWNED_BY_ENEMY", "team-2", "team-1", teamColors)).toBe("#ff0000");
    expect(territoryStateStroke("VULNERABLE", "team-2", "team-1", teamColors)).toBeDefined();
    expect(territoryStateFill("PROTECTED_COOLDOWN", "team-1", "team-1", teamColors)).toMatch(/40$/);
  });

  it("formats conquest summary stats", () => {
    const stats = conquestSummaryStats(
      {
        runId: "run-1",
        distanceMeters: 1200,
        durationSeconds: 600,
        averagePace: 500,
        conquered: [{ id: "event-1", userId: "user-1", teamId: "team-1", territoryCellId: "cell-1", trailId: null, territoryId: null, runId: "run-1", type: "CLAIM", previousOwnerTeamId: null, newOwnerTeamId: "team-1", pointsAwarded: 15, createdAt: new Date().toISOString() }],
        reinforced: [],
        stolen: [],
        contested: [],
        suspicious: false,
        pointsAwarded: 15,
      },
      0,
      2,
    );

    expect(stats.claimed).toBe(1);
    expect(stats.trails).toBe(2);
    expect(stats.points).toBe(15);
  });

  it("disables start run when GPS is unavailable", () => {
    expect(canStartRun({ hasGpsPermission: false, hasLocation: true, hasCity: true, hasTeam: true, starting: false })).toBe(false);
    expect(canStartRun({ hasGpsPermission: true, hasLocation: true, hasCity: true, hasTeam: true, starting: false })).toBe(true);
  });
});
