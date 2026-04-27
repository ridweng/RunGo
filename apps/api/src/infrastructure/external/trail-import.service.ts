import { Injectable } from "@nestjs/common";
import type { ExternalTrailSourcePort, ImportedTrail } from "../../application/ports/external-trail-source";

@Injectable()
export class TrailImportService implements ExternalTrailSourcePort {
  async importForCity(_city: string, _country: string): Promise<ImportedTrail[]> {
    return [];
  }
}
