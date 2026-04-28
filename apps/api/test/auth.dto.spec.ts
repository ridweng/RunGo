import { validate } from "class-validator";
import { RegisterDto } from "../src/application/dto/auth.dto";

describe("RegisterDto", () => {
  it("rejects weak password formats", async () => {
    const dto = new RegisterDto();
    dto.name = "Runner One";
    dto.email = "runner@example.com";
    dto.password = "weakpassword123";
    dto.confirmPassword = "weakpassword123";
    dto.country = "United Kingdom";
    dto.city = "London";

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === "password")).toBe(true);
  });

  it("rejects password confirmation mismatches", async () => {
    const dto = new RegisterDto();
    dto.name = "Runner One";
    dto.email = "runner@example.com";
    dto.password = "Runner123!";
    dto.confirmPassword = "Runner123?";
    dto.country = "United Kingdom";
    dto.city = "London";

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === "confirmPassword")).toBe(true);
  });
});
