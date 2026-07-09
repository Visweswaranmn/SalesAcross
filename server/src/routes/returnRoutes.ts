import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listReturns, createReturn, approveReturn, rejectReturn, refundReturn } from "../controllers/returnController";

const router = Router();

router.use(authenticate);

router.get("/", listReturns);
router.post("/", createReturn);
router.patch("/:id/approve", authorize("admin", "sales_manager"), approveReturn);
router.patch("/:id/reject", authorize("admin", "sales_manager"), rejectReturn);
router.patch("/:id/refund", authorize("admin", "sales_manager"), refundReturn);

export default router;
