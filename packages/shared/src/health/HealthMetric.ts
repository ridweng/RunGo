export type HealthMetricType =
  | "runningDistance"
  | "duration"
  | "averagePace"
  | "heartRateAverage"
  | "heartRateMaximum"
  | "activeEnergyBurned"
  | "steps"
  | "route"
  | "sourceDevice";

export type HealthMetric = {
  type: HealthMetricType;
  value: number | string;
  unit?: "meters" | "seconds" | "secondsPerKm" | "bpm" | "kilocalories" | "steps" | "text";
};
