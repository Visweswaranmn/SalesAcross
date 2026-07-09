import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { listSiteVisits, upsertSiteVisit } from "../controllers/siteVisitController";

const router = Router();

router.use(authenticate);

router.get("/", listSiteVisits);
router.post("/", upsertSiteVisit);

export default router;
