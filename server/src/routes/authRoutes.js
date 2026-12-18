import { Router } from "express";
import {
  signup,
  login,
  adminLogin,
  me,
  changePassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.post("/signup", signup);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.get("/me", protect, me);
router.post("/change-password", protect, changePassword);

export default router;