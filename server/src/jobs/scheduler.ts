import cron from "node-cron";
import { runNotificationChecks } from "./notificationChecks";

const SCHEDULE = process.env.NOTIFICATION_CRON_SCHEDULE || "*/15 * * * *";

export function startNotificationScheduler(): void {
  cron.schedule(SCHEDULE, async () => {
    try {
      const result = await runNotificationChecks();
      const total = result.lowSales + result.targetAchieved + result.highPerformingProducts + result.lowInventory;
      if (total > 0) {
        console.log(`[notifications] created ${total} notification(s)`, result);
      }
    } catch (err) {
      console.error("[notifications] scheduled check failed", err);
    }
  });
  console.log(`[notifications] scheduler started (${SCHEDULE})`);
}
