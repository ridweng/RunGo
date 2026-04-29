export type RootStackParamList = {
  Login: { email?: string } | undefined;
  Register:
    | {
        verificationEmail?: string;
        password?: string;
        country?: string;
        city?: string;
      }
    | undefined;
  MainMap: undefined;
  RunTracking: undefined;
  RunSummary: undefined;
  TerritoryDetails: { territoryId: string };
  Team: undefined;
  ProfileSettings: undefined;
  UserStats: undefined;
};
