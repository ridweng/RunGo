import type { AuthUser } from "@rungo/types";
import type { Request } from "express";

export type RequestWithUser = Request & {
  user: AuthUser;
};
