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
const MAX_PAGE_SIZE = 100;
const redactedColumns = ["passwordHash", "tokenHash", "refreshToken", "refreshTokenHash", "secret", "apiKey", "accessToken", "refreshToken"];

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

  tableColumns(tableName: string) {
    const model = Prisma.dmmf.datamodel.models.find((item) => item.name === tableName);
    if (!model) throw new NotFoundException("Unknown table");
    return model.fields.map((field) => ({
      name: field.name,
      type: field.type,
      kind: field.kind,
      isList: field.isList,
      isRequired: field.isRequired,
      isId: field.isId,
      isUnique: field.isUnique,
      redacted: this.isRedactedColumn(field.name),
    }));
  }

  async tableRows(tableName: string, page = 1, pageSize = 25) {
    if (!this.isTableName(tableName)) throw new NotFoundException("Unknown table");
    const safePage = Math.max(1, page);
    const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, pageSize));
    const delegateName = tableDelegates[tableName];
    const delegate = this.prisma[delegateName] as unknown as {
      count: () => Promise<number>;
      findMany: (args: { skip: number; take: number }) => Promise<unknown[]>;
    };

    const [total, rows] = await Promise.all([
      delegate.count(),
      delegate.findMany({ skip: (safePage - 1) * safePageSize, take: safePageSize }),
    ]);

    return {
      tableName,
      page: safePage,
      pageSize: safePageSize,
      total,
      rows: rows.map((row) => this.redactRow(row)),
    };
  }

  private isTableName(value: string): value is TableName {
    return value in tableDelegates;
  }

  private redactRow(row: unknown): unknown {
    if (!row || typeof row !== "object" || Array.isArray(row)) return row;
    const source = row as Record<string, unknown>;
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      sanitized[key] = this.isRedactedColumn(key) ? "[REDACTED]" : value;
    }
    return sanitized;
  }

  private isRedactedColumn(columnName: string) {
    const normalized = columnName.toLowerCase();
    return redactedColumns.some((token) => normalized.includes(token.toLowerCase()));
  }
}
