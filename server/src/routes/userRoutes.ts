import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listUsers, updateUserRole } from "../controllers/userController";

const router = Router();

router.get("/", authenticate, authorize("admin", "sales_manager"), listUsers);
router.patch("/:id/role", authenticate, authorize("admin"), updateUserRole);

export default router;
