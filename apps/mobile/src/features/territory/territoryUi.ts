import type { ConquestSummaryDto, TerritoryGameplayStatus } from "@rungo/types";
import { colors } from "../../theme/colors";

export function territoryStroke(controlledByTeamId: string | null, userTeamId: string | null, teamColors: Map<string, string>) {
  if (controlledByTeamId && controlledByTeamId === userTeamId) return colors.success;
  if (controlledByTeamId) return teamColors.get(controlledByTeamId) ?? colors.orange;
  return colors.cyan;
}

export function territoryStateStroke(status: TerritoryGameplayStatus, ownerTeamId: string | null, userTeamId: string | null, teamColors: Map<string, string>) {
  if (status === "CONTESTED" || status === "CAPTURING") return colors.orange;
  if (status === "VULNERABLE") return colors.rose;
  if (status === "PROTECTED_COOLDOWN") return colors.cyan;
  return territoryStroke(ownerTeamId, userTeamId, teamColors);
}

export function territoryStateFill(status: TerritoryGameplayStatus, ownerTeamId: string | null, userTeamId: string | null, teamColors: Map<string, string>) {
  const alpha = status === "PROTECTED_COOLDOWN" ? "40" : status === "VULNERABLE" || status === "CONTESTED" ? "36" : "26";
  return `${territoryStateStroke(status, ownerTeamId, userTeamId, teamColors)}${alpha}`;
}

export function canStartRun(input: { hasGpsPermission: boolean; hasLocation: boolean; hasCity: boolean; hasTeam: boolean; starting: boolean }) {
  return input.hasGpsPermission && input.hasLocation && input.hasCity && input.hasTeam && !input.starting;
}

export function conquestSummaryStats(summary: ConquestSummaryDto, territoryClaims: number, trailClaims: number) {
  return {
    claimed: summary.conquered.length || territoryClaims,
    stolen: summary.stolen.length,
    reinforced: summary.reinforced.length,
    trails: trailClaims,
    points: summary.pointsAwarded,
    suspicious: summary.suspicious,
  };
}
