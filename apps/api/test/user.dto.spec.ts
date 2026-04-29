import { ValidationPipe } from "@nestjs/common";
import { UpdateMeDto } from "../src/application/dto/user.dto";

describe("UpdateMeDto", () => {
  it("rejects attempts to update the dev GPS simulator capability", async () => {
    const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

    await expect(
      pipe.transform(
        { username: "runner_one", canUseDevGpsSimulator: true },
        { type: "body", metatype: UpdateMeDto },
      ),
    ).rejects.toMatchObject({
      response: expect.objectContaining({
        message: expect.arrayContaining(["property canUseDevGpsSimulator should not exist"]),
      }),
    });
  });
});
