import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { getSalesReport, getRevenueReport, getCustomerReport, getProductReport } from "../controllers/reportController";

const router = Router();

router.use(authenticate);

router.get("/sales", getSalesReport);
router.get("/revenue", getRevenueReport);
router.get("/customers", getCustomerReport);
router.get("/products", getProductReport);

export default router;
