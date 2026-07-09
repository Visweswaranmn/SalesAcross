import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { getDashboardKpis } from "../controllers/dashboardController";

const router = Router();

router.get("/kpis", authenticate, getDashboardKpis);

export default router;
