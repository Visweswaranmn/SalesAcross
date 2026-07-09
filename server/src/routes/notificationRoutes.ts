import { Router } from "express";
import { authenticate } from "../middleware/auth";
import {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  runChecksNow,
} from "../controllers/notificationController";

const router = Router();

router.use(authenticate);

router.get("/", listNotifications);
router.get("/unread-count", getUnreadCount);
router.post("/mark-all-read", markAllAsRead);
router.patch("/:id/read", markAsRead);
router.post("/run-checks", runChecksNow);

export default router;
