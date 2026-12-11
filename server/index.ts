import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { createContext } from "../_core/context";
import { getDb, upsertUser } from "../db";
import { appRouter } from "../routers";

const root = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT ?? 3000);
const localDevAuth = process.env.LOCAL_DEV_AUTH !== "false" && process.env.NODE_ENV !== "production";
let httpRequestsTotal = 0;

if (process.env.NODE_ENV === "production") {
  throw new Error("This local setup does not include production OAuth authentication.");
}

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb", strict: true }));
app.use((req, _res, next) => {
  if (req.path !== "/api/metrics") httpRequestsTotal += 1;
  next();
});
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.get("/api/ready", async (_req, res) => {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database is not available.");
    await db.$client.execute("select 1");
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "not_ready" });
  }
});
app.get("/api/metrics", (_req, res) => {
  const memory = process.memoryUsage();
  res.type("text/plain; version=0.0.4; charset=utf-8").send([
    "# HELP process_uptime_seconds Process uptime in seconds",
    "# TYPE process_uptime_seconds gauge",
    `process_uptime_seconds ${process.uptime()}`,
    "# HELP process_resident_memory_bytes Resident memory size in bytes",
    "# TYPE process_resident_memory_bytes gauge",
    `process_resident_memory_bytes ${memory.rss}`,
    "# HELP deskflow_http_requests_total Total HTTP requests excluding metrics scrapes",
    "# TYPE deskflow_http_requests_total counter",
    `deskflow_http_requests_total ${httpRequestsTotal}`,
    "",
  ].join("\n"));
});
app.use("/api/trpc", createExpressMiddleware({
  router: appRouter,
  createContext: ({ req, res }) => createContext({ req, res }),
}));

async function start() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  await db.$client.execute("PRAGMA foreign_keys = ON");
  await db.$client.execute("select 1");

  if (localDevAuth) {
    await upsertUser({
      openId: "deskflow-local-dev",
      name: "Agente local",
      email: "local@deskflow.test",
      loginMethod: "local-development",
      role: "admin",
      lastSignedIn: new Date(),
    });
  }

  if (process.env.NODE_ENV === "production") {
    const clientDist = path.resolve(root, "../dist/client");
    app.use(express.static(clientDist));
    app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      configFile: path.resolve(root, "../vite.config.ts"),
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(port, process.env.HOST ?? "127.0.0.1", () => {
    console.log(`DeskFlow running at http://localhost:${port}`);
  });
}

start().catch(error => {
  console.error("[DeskFlow] Startup failed:", error);
  process.exitCode = 1;
});
