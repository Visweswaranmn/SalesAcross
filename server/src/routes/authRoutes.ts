import { Router } from "express";
import { register, login, refresh, logout, me } from "../controllers/authController";
import { authenticate } from "../middleware/auth";

const router = Router();

// Public: anyone can self-register. Role assignment is handled server-side in the
// controller (first account becomes admin; everyone after that is sales_executive).
router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", authenticate, me);

export default router;
