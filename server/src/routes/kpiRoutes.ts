import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { getKpis } from "../controllers/kpiController";

const router = Router();

router.get("/", authenticate, getKpis);

export default router;
