import { Router } from "express";
import {
  signup,
  login,
  adminLogin,
  me,
  changePassword,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { forgotPassword, verifyOtp, resetPassword } from "../controllers/authController.js";

const router = Router();
router.post("/signup", signup);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.get("/me", protect, me);
router.post("/change-password", protect, changePassword);
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

export default router;