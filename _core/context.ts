import type { Request, Response } from "express";
import { getUserByOpenId } from "../db";
import type { User } from "../drizzle/schema";

export type TrpcContext = {
  req: Request;
  res: Response;
  user: User | null;
};

export async function createContext(input: { req: Request; res: Response }): Promise<TrpcContext> {
  const localDevAuth = process.env.LOCAL_DEV_AUTH !== "false" && process.env.NODE_ENV !== "production";
  const user = localDevAuth ? (await getUserByOpenId("deskflow-local-dev")) ?? null : null;
  return { ...input, user };
}
