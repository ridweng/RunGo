export type RootStackParamList = {
  Login: { email?: string } | undefined;
  Register: undefined;
  MainMap: undefined;
  RunTracking: undefined;
  RunSummary: undefined;
  TerritoryDetails: { territoryId: string };
  Team: undefined;
  ProfileSettings: undefined;
  UserStats: undefined;
};
