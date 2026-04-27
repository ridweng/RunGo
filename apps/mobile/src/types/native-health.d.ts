declare module "react-native-health" {
  const AppleHealthKit: {
    Constants?: {
      Permissions?: Record<string, string>;
    };
    initHealthKit?: (permissions: Record<string, unknown>, callback: (error?: string) => void) => void;
    saveWorkout?: (workout: Record<string, unknown>, callback: (error?: string, result?: unknown) => void) => void;
  };
  export default AppleHealthKit;
}

declare module "react-native-health-connect" {
  export function initialize(): Promise<boolean>;
  export function requestPermission(permissions: Array<{ accessType: "read" | "write"; recordType: string }>): Promise<unknown>;
  export function insertRecords(records: Array<Record<string, unknown>>): Promise<unknown>;
}
