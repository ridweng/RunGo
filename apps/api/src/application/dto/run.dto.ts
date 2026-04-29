import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsIn, IsNumber, IsOptional, IsUUID, Max, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class StartRunDto {
  @IsUUID()
  cityId!: string;
}

export class GpsPointDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsDateString()
  timestamp!: string;

  @IsOptional()
  @IsNumber()
  accuracyMeters?: number;

  @IsOptional()
  @IsNumber()
  altitudeMeters?: number;

  @IsOptional()
  @IsNumber()
  speedMetersPerSecond?: number;
}

export class FinishRunDto {
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(20000)
  @ValidateNested({ each: true })
  @Type(() => GpsPointDto)
  gpsTrace!: GpsPointDto[];

  @IsOptional()
  @IsIn(["REAL", "SIMULATED"])
  locationSource?: "REAL" | "SIMULATED";

  @IsOptional()
  @IsBoolean()
  isDevSimulated?: boolean;
}
