import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "./prisma/prisma.service";

const tableDelegates = {
  User: "user",
  RefreshToken: "refreshToken",
  Team: "team",
  City: "city",
  Trail: "trail",
  Territory: "territory",
  Run: "run",
  Conquest: "conquest",
  UsageEvent: "usageEvent",
  HealthConnection: "healthConnection",
  HealthSyncLog: "healthSyncLog",
} as const;

type TableName = keyof typeof tableDelegates;

@Injectable()
export class SchemaExplorerService {
  constructor(private readonly prisma: PrismaService) {}

  schemas() {
    return Prisma.dmmf.datamodel.models.map((model) => ({
      name: model.name,
      fields: model.fields.map((field) => ({
        name: field.name,
        kind: field.kind,
        type: field.type,
        isList: field.isList,
        isRequired: field.isRequired,
        isId: field.isId,
        isUnique: field.isUnique,
      })),
    }));
  }

  tables() {
    return Object.keys(tableDelegates);
  }

  async tableRows(tableName: string, page = 1, pageSize = 25) {
    if (!this.isTableName(tableName)) throw new NotFoundException("Unknown table");
    const delegateName = tableDelegates[tableName];
    const delegate = this.prisma[delegateName] as unknown as {
      count: () => Promise<number>;
      findMany: (args: { skip: number; take: number }) => Promise<unknown[]>;
    };

    const [total, rows] = await Promise.all([
      delegate.count(),
      delegate.findMany({ skip: (page - 1) * pageSize, take: pageSize }),
    ]);

    return { tableName, page, pageSize, total, rows };
  }

  private isTableName(value: string): value is TableName {
    return value in tableDelegates;
  }
}
