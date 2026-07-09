import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listCategories, createCategory, updateCategory, deleteCategory } from "../controllers/categoryController";

const router = Router();

router.use(authenticate);

router.get("/", listCategories);
router.post("/", authorize("admin", "sales_manager"), createCategory);
router.put("/:id", authorize("admin", "sales_manager"), updateCategory);
router.delete("/:id", authorize("admin", "sales_manager"), deleteCategory);

export default router;
