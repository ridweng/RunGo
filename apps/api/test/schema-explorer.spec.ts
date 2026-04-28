import { SchemaExplorerService } from "../src/infrastructure/database/schema-explorer.service";

describe("SchemaExplorerService", () => {
  it("redacts sensitive columns in table rows", async () => {
    const prismaMock = {
      user: {
        count: jest.fn().mockResolvedValue(1),
        findMany: jest.fn().mockResolvedValue([{ id: "u1", email: "runner@example.com", passwordHash: "hash-123" }]),
      },
    };

    const service = new SchemaExplorerService(prismaMock as never);
    const result = await service.tableRows("User", 1, 25);
    const row = result.rows[0] as Record<string, string>;

    expect(row.passwordHash).toBe("[REDACTED]");
    expect(row.email).toBe("runner@example.com");
  });
});

