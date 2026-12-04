import "dotenv/config";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { validateEnvironment } from "./config/env.js";
import dns from "node:dns";
async function startServer() {
  validateEnvironment();

  // Use Google DNS for MongoDB SRV lookup
  dns.setServers(["8.8.8.8", "1.1.1.1"]);

  await connectDB();
  const port = Number(process.env.PORT) || 5000;
  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`Digital Scam Detection API listening on port ${port}.`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received; shutting down API.`);
    server.close(async (error) => {
      if (error) {
        console.error("Error closing the HTTP server:", error);
        process.exitCode = 1;
      }
      const { disconnectDB } = await import("./config/db.js");
      await disconnectDB();
    });
  }

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("Could not start the API:", error.message);
  process.exitCode = 1;
});
