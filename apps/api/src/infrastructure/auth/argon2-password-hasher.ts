import { createHash } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import argon2 from "argon2";
import type { PasswordHasherPort } from "../../application/ports/security";

@Injectable()
export class Argon2PasswordHasher implements PasswordHasherPort {
  constructor(private readonly config: ConfigService) {}

  async hash(password: string) {
    return argon2.hash(this.withPepper(password));
  }

  async verify(hash: string, password: string) {
    return argon2.verify(hash, this.withPepper(password));
  }

  secureHash(value: string) {
    return createHash("sha256").update(value).digest("hex");
  }

  private withPepper(value: string) {
    return `${value}${this.config.getOrThrow<string>("PASSWORD_PEPPER")}`;
  }
}
