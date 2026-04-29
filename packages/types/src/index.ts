export type UUID = string;

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type GpsPoint = Coordinates & {
  timestamp: string;
  accuracyMeters?: number;
  altitudeMeters?: number;
  speedMetersPerSecond?: number;
};

export type GeoJsonLineString = {
  type: "LineString";
  coordinates: [number, number][];
};

export type GeoJsonPolygon = {
  type: "Polygon";
  coordinates: [number, number][][];
};

export type UserRole = "USER" | "ADMIN";
export type RunStatus = "STARTED" | "COMPLETED" | "CANCELLED";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type ExternalSyncStatus = "NOT_SYNCED" | "SYNCED" | "FAILED" | "PARTIAL" | "IMPORTED";
export type LocationSource = "REAL" | "SIMULATED";
export type TerritoryGameplayStatus =
  | "NEUTRAL"
  | "OWNED_BY_MY_TEAM"
  | "OWNED_BY_ENEMY"
  | "CONTESTED"
  | "VULNERABLE"
  | "CAPTURING"
  | "PROTECTED_COOLDOWN";
export type TerritoryEventType = "CLAIM" | "STEAL" | "REINFORCE" | "CONTEST" | "DECAY";
export type HealthProviderId =
  | "APPLE_HEALTH"
  | "ANDROID_HEALTH_CONNECT"
  | "GARMIN"
  | "FITBIT"
  | "STRAVA"
  | "POLAR"
  | "SUUNTO"
  | "COROS"
  | "WAHOO"
  | "MOCK";

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponseDto = AuthTokens & {
  user: AuthUser;
};

export type RegistrationResponseDto = {
  status: "verification_required";
  message: string;
  email: string;
};

export type AuthUser = {
  id: UUID;
  email: string;
  name: string;
  username: string;
  role: UserRole;
  country: string;
  city: string;
  languagePreference: "en" | "es" | null;
  teamId: UUID | null;
  canUseDevGpsSimulator: boolean;
};

export type TeamInviteStatus = "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";

export type TeamInviteDto = {
  id: UUID;
  teamId: UUID;
  teamName: string;
  teamColor: string;
  invitedByUserId: UUID;
  invitedByName: string;
  invitedEmail: string;
  invitedUserId: UUID | null;
  status: TeamInviteStatus;
  expiresAt: string;
  acceptedAt: string | null;
  declinedAt: string | null;
  createdAt: string;
};

export type CityDto = {
  id: UUID;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
};

export type TeamDto = {
  id: UUID;
  name: string;
  color: string;
  city: string;
  country: string;
  score?: number;
};

export type TrailDto = {
  id: UUID;
  cityId: UUID;
  name: string;
  description: string;
  difficulty: Difficulty;
  distanceMeters: number;
  estimatedDurationMinutes: number;
  geoJsonPath: GeoJsonLineString;
  source: string;
  ownerTeamId?: UUID | null;
  controlStrength?: number;
  status?: TerritoryGameplayStatus;
  completionThreshold?: number;
};

export type TerritoryDto = {
  id: UUID;
  cityId: UUID;
  name: string;
  geoJsonPolygon: GeoJsonPolygon;
  controlledByTeamId: UUID | null;
  controlStrength?: number;
  status?: TerritoryGameplayStatus;
  holdSeconds?: number;
  protectionExpiresAt?: string | null;
};

export type TerritoryCellDto = {
  id: UUID;
  cityId: UUID;
  h3Index: string | null;
  gridKey: string;
  centerLat: number;
  centerLng: number;
  polygonGeoJson: GeoJsonPolygon;
  ownerTeamId: UUID | null;
  controlStrength: number;
  status: TerritoryGameplayStatus;
  lastCapturedAt: string | null;
  lastReinforcedAt: string | null;
  protectionExpiresAt: string | null;
};

export type TerritoryEventDto = {
  id: UUID;
  userId: UUID;
  teamId: UUID;
  territoryCellId: UUID | null;
  trailId: UUID | null;
  territoryId: UUID | null;
  runId: UUID;
  type: TerritoryEventType;
  previousOwnerTeamId: UUID | null;
  newOwnerTeamId: UUID | null;
  pointsAwarded: number;
  createdAt: string;
};

export type CaptureRuleConfigDto = {
  hexClaimRadiusMeters: number;
  zoneHoldSeconds: number;
  trailCompletionThreshold: number;
  stealThreshold: number;
  decayHours: number;
  cooldownMinutes: number;
  vulnerabilityHours: number;
};

export type MapStateDto = {
  cityId: UUID | null;
  cells: TerritoryCellDto[];
  trails: TrailDto[];
  zones: TerritoryDto[];
  eligibleTargets: Array<{ id: UUID; type: "CELL" | "TRAIL" | "ZONE"; name: string; distanceMeters: number; state: TerritoryGameplayStatus }>;
  rules: CaptureRuleConfigDto;
};

export type ConquestSummaryDto = {
  runId: UUID;
  distanceMeters: number;
  durationSeconds: number;
  averagePace: number;
  conquered: TerritoryEventDto[];
  reinforced: TerritoryEventDto[];
  stolen: TerritoryEventDto[];
  contested: TerritoryEventDto[];
  suspicious: boolean;
  pointsAwarded: number;
};

export type RunFinishResponseDto = {
  run: RunDto;
  conquests: ConquestDto[];
  conquestSummary: ConquestSummaryDto;
};

export type TerritorySummaryDto = {
  teamId: UUID;
  cellsOwned: number;
  trailsOwned: number;
  zonesOwned: number;
  controlStrength: number;
  points: number;
};

export type CityLeaderboardEntryDto = {
  teamId: UUID;
  name: string;
  color: string;
  cityId: UUID;
  city: string;
  country: string;
  cellsOwned: number;
  trailsOwned: number;
  zonesOwned: number;
  points: number;
};

export type RunDto = {
  id: UUID;
  userId: UUID;
  cityId: UUID;
  startedAt: string;
  endedAt: string | null;
  distanceMeters: number;
  durationSeconds: number;
  averagePace: number;
  gpsTrace: GpsPoint[];
  status: RunStatus;
  locationSource: LocationSource;
  isDevSimulated: boolean;
  externalProvider: HealthProviderId | null;
  externalWorkoutId: string | null;
  externalSyncStatus: ExternalSyncStatus;
  syncedToHealthAt: string | null;
  importedFromHealthAt: string | null;
  heartRateAvg: number | null;
  heartRateMax: number | null;
  caloriesBurned: number | null;
  steps: number | null;
  sourceDevice: string | null;
};

export type ConquestDto = {
  id: UUID;
  userId: UUID;
  teamId: UUID;
  trailId: UUID | null;
  territoryId: UUID | null;
  runId: UUID;
  cityId: UUID;
  country: string;
  conqueredAt: string;
};

export type UsageMetricDto = {
  label: string;
  value: number;
};

export type TeamLeaderboardDto = {
  teamId: UUID;
  name: string;
  color: string;
  city: string;
  country: string;
  territories: number;
  trails: number;
  runs: number;
  score: number;
};

export type AdminTerritoryMetricsDto = {
  claimedCellCountByTeam: Array<{ teamId: UUID; teamName: string; color: string; count: number }>;
  ownershipByTeam: Array<{ teamId: UUID; teamName: string; color: string; cells: number; trails: number; zones: number; points: number }>;
  recentEvents: TerritoryEventDto[];
  vulnerable: Array<{ id: UUID; type: "CELL" | "TRAIL" | "ZONE"; name: string; ownerTeamId: UUID | null; controlStrength: number }>;
  suspicious: Array<{ id: UUID; userId: UUID; runId: UUID | null; reason: string; severity: string; createdAt: string }>;
};

export type AdminOverviewDto = {
  users: number;
  activeUsers: number;
  dailyActiveUsers: number;
  weeklyActiveUsers: number;
  monthlyActiveUsers: number;
  runsStarted: number;
  runsCompleted: number;
  territoriesConquered: number;
  appOpens: number;
  teamLeaderboard: TeamLeaderboardDto[];
};

export type HealthConnectionDto = {
  id: UUID;
  userId: UUID;
  provider: HealthProviderId;
  platform: "ios" | "android" | "external" | "mock";
  permissionsGranted: boolean;
  importEnabled: boolean;
  exportEnabled: boolean;
  lastSyncAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type HealthSyncLogDto = {
  id: UUID;
  userId: UUID;
  provider: HealthProviderId;
  direction: "IMPORT" | "EXPORT";
  status: "SUCCESS" | "FAILED" | "PARTIAL";
  message: string | null;
  createdAt: string;
};

export type HealthProviderDto = {
  provider: HealthProviderId;
  displayName: string;
  platform: "ios" | "android" | "external" | "mock";
  supportsRead: boolean;
  supportsWrite: boolean;
  supportsRoute: boolean;
  supportsHeartRate: boolean;
  supportsCalories: boolean;
  supportsSteps: boolean;
  futureProvider?: boolean;
};

export type HealthStatusDto = {
  providers: HealthProviderDto[];
  connections: HealthConnectionDto[];
};

export type HealthAdminOverviewDto = {
  appleHealthUsers: number;
  androidHealthConnectUsers: number;
  connectedUsers: number;
  importedWorkouts: number;
  exportedWorkouts: number;
  syncSuccessRate: number;
  syncErrors: number;
  popularSourceDevices: UsageMetricDto[];
};

export type AdminUserDto = AuthUser & {
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

export type PaginatedResult<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
};
