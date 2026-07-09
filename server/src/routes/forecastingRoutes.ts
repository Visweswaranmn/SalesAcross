import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { getForecast } from "../controllers/forecastingController";

const router = Router();

router.get("/", authenticate, getForecast);

export default router;
