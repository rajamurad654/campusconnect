import { Router } from "express";
import {
  createComplaint,
  listMine,
  updateMine,
  deleteMine,
} from "../controllers/complaintController.js";
import { protect } from "../middleware/auth.js";
import { uploadEvidence } from "../middleware/upload.js";

const studentOnly = (req, res, next) =>
  req.user.role === "student"
    ? next()
    : res.status(403).json({ message: "Only students can file complaints" });

const router = Router();
router.use(protect, studentOnly);
router.get("/", listMine);
router.post("/", uploadEvidence, createComplaint);
router.patch("/:id", uploadEvidence, updateMine);
router.delete("/:id", deleteMine);

export default router;