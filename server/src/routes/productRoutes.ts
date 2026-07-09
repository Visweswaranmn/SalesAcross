import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductPerformance,
} from "../controllers/productController";

const router = Router();

router.use(authenticate);

router.get("/performance", getProductPerformance);
router.get("/", listProducts);
router.post("/", authorize("admin", "sales_manager"), createProduct);
router.get("/:id", getProduct);
router.put("/:id", authorize("admin", "sales_manager"), updateProduct);
router.delete("/:id", authorize("admin", "sales_manager"), deleteProduct);

export default router;
