import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { requireAuth, requireAdmin } from "../middlewares/authMiddleware";

const router = Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.get("/me", requireAuth, AuthController.me);
router.get("/users", requireAuth, requireAdmin, AuthController.getAllUsers);
router.get("/field-workers", requireAuth, AuthController.getFieldWorkers);
router.get("/departments", AuthController.getDepartments);

export default router;
