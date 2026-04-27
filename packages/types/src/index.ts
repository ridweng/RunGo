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

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponseDto = AuthTokens & {
  user: AuthUser;
};

export type AuthUser = {
  id: UUID;
  email: string;
  username: string;
  role: UserRole;
  country: string;
  city: string;
  teamId: UUID | null;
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
