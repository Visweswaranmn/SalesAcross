import "./env";

import { createApp } from "./app";
import { connectDB } from "./config/db";
import { startNotificationScheduler } from "./jobs/scheduler";

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

async function main(): Promise<void> {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not set in the environment");
  }

  await connectDB(MONGODB_URI);

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
  });

  startNotificationScheduler();
}

main().catch((err) => {
  console.error("[server] failed to start", err);
  process.exit(1);
});
