import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Max, Min } from "class-validator";
import { GpsPointDto } from "../run.dto";
import { ValidateNested, IsArray, ArrayMaxSize } from "class-validator";
import { Type } from "class-transformer";

export enum HealthProviderDtoEnum {
  APPLE_HEALTH = "APPLE_HEALTH",
  ANDROID_HEALTH_CONNECT = "ANDROID_HEALTH_CONNECT",
  GARMIN = "GARMIN",
  FITBIT = "FITBIT",
  STRAVA = "STRAVA",
  POLAR = "POLAR",
  SUUNTO = "SUUNTO",
  COROS = "COROS",
  WAHOO = "WAHOO",
  MOCK = "MOCK",
}

export enum HealthPlatformDtoEnum {
  ios = "ios",
  android = "android",
  external = "external",
  mock = "mock",
}

export enum ExternalSyncStatusDtoEnum {
  NOT_SYNCED = "NOT_SYNCED",
  SYNCED = "SYNCED",
  FAILED = "FAILED",
  PARTIAL = "PARTIAL",
  IMPORTED = "IMPORTED",
}

export class ConnectHealthDto {
  @IsEnum(HealthProviderDtoEnum)
  provider!: HealthProviderDtoEnum;

  @IsEnum(HealthPlatformDtoEnum)
  platform!: HealthPlatformDtoEnum;

  @IsBoolean()
  permissionsGranted!: boolean;

  @IsBoolean()
  importEnabled!: boolean;

  @IsBoolean()
  exportEnabled!: boolean;
}

export class DisconnectHealthDto {
  @IsEnum(HealthProviderDtoEnum)
  provider!: HealthProviderDtoEnum;
}

export class SyncHealthDto {
  @IsEnum(HealthProviderDtoEnum)
  provider!: HealthProviderDtoEnum;

  @IsOptional()
  @IsBoolean()
  importEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  exportEnabled?: boolean;
}

export class ImportHealthWorkoutDto {
  @IsEnum(HealthProviderDtoEnum)
  provider!: HealthProviderDtoEnum;

  @IsString()
  @Length(1, 160)
  externalWorkoutId!: string;

  @IsUUID()
  cityId!: string;

  @IsString()
  startTime!: string;

  @IsString()
  endTime!: string;

  @IsInt()
  @Min(1)
  durationSeconds!: number;

  @IsInt()
  @Min(1)
  distanceMeters!: number;

  @IsNumber()
  @Min(0)
  averagePace!: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20000)
  @ValidateNested({ each: true })
  @Type(() => GpsPointDto)
  gpsTrace?: GpsPointDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(260)
  heartRateAvg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(260)
  heartRateMax?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  caloriesBurned?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  steps?: number;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  sourceDevice?: string;
}

export class HealthMetadataDto {
  @IsOptional()
  @IsEnum(HealthProviderDtoEnum)
  externalProvider?: HealthProviderDtoEnum;

  @IsOptional()
  @IsString()
  @Length(1, 160)
  externalWorkoutId?: string;

  @IsOptional()
  @IsEnum(ExternalSyncStatusDtoEnum)
  externalSyncStatus?: ExternalSyncStatusDtoEnum;

  @IsOptional()
  @IsString()
  syncedToHealthAt?: string;

  @IsOptional()
  @IsString()
  importedFromHealthAt?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(260)
  heartRateAvg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(260)
  heartRateMax?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  caloriesBurned?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  steps?: number;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  sourceDevice?: string;
}
