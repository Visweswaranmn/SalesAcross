import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listBrands, createBrand, updateBrand, deleteBrand } from "../controllers/brandController";

const router = Router();

router.use(authenticate);

router.get("/", listBrands);
router.post("/", authorize("admin", "sales_manager"), createBrand);
router.put("/:id", authorize("admin", "sales_manager"), updateBrand);
router.delete("/:id", authorize("admin", "sales_manager"), deleteBrand);

export default router;
