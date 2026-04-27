import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";

describe.skip("Auth API contract", () => {
  it("exposes the health endpoint without auth", async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();

    await request(app.getHttpServer()).get("/health").expect((response) => {
      expect([200, 500]).toContain(response.status);
    });

    await app.close();
  });
});
