import type { Request } from "express";

export function getSessionCookieOptions(req: Request) {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: req.protocol === "https",
  };
}
