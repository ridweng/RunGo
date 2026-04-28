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
};

export type TerritoryDto = {
  id: UUID;
  cityId: UUID;
  name: string;
  geoJsonPolygon: GeoJsonPolygon;
  controlledByTeamId: UUID | null;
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
