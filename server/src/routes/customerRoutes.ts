import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerOrders,
} from "../controllers/customerController";

const router = Router();

router.use(authenticate);

router.get("/", listCustomers);
router.post("/", createCustomer);
router.get("/:id", getCustomer);
router.get("/:id/orders", getCustomerOrders);
router.put("/:id", authorize("admin", "sales_manager"), updateCustomer);
router.delete("/:id", authorize("admin", "sales_manager"), deleteCustomer);

export default router;
