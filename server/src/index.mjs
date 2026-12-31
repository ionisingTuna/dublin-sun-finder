// Entry point for the SunnySip API.
//
// Environment:
//   PORT             port to listen on (default 8787)
//   DATABASE_PATH    SQLite file (default data/sunnysip.db)
//   ADMIN_TOKEN      enables the moderation endpoints when set
//   ALLOWED_ORIGIN   origin allowed to call the API (default: any origin)

import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { createApp } from "./app.mjs";
import { openStore } from "./store.mjs";
import { createSunService } from "./sun.mjs";

const port = Number(process.env.PORT ?? 8787);
const databasePath = resolve(process.env.DATABASE_PATH ?? "data/sunnysip.db");
const adminToken = process.env.ADMIN_TOKEN ?? "";
const allowedOrigin = process.env.ALLOWED_ORIGIN ?? "*";

mkdirSync(dirname(databasePath), { recursive: true });

const store = openStore(databasePath);
const sun = createSunService();
const server = createServer(createApp({ store, sun, adminToken, allowedOrigin }));

server.listen(port, () => {
  console.log(`SunnySip API listening on http://localhost:${port}`);
  console.log(`Database: ${databasePath}`);
  if (!adminToken) console.warn("ADMIN_TOKEN is not set, so moderation endpoints are switched off.");
});

function shutdown(signal) {
  console.log(`SunnySip API stopping (${signal})`);
  server.close(() => {
    store.close();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
