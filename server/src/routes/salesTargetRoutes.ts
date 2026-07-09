import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { listSalesTargets, upsertSalesTarget, deleteSalesTarget } from "../controllers/salesTargetController";

const router = Router();

router.use(authenticate);

router.get("/", listSalesTargets);
router.post("/", upsertSalesTarget);
router.delete("/:id", deleteSalesTarget);

export default router;
