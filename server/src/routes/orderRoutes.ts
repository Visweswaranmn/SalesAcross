import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { listOrders, getOrder, createOrder, updateOrderItems, updateOrderStatus } from "../controllers/orderController";

const router = Router();

router.use(authenticate);

router.get("/", listOrders);
router.post("/", createOrder);
router.get("/:id", getOrder);
router.put("/:id/items", updateOrderItems);
router.patch("/:id/status", updateOrderStatus);

export default router;
