import { Router } from "express";
import multer from "multer";
import { getProfile, updateProfile, deleteProfile } from "../controllers/profileController.js";
import { protect } from "../middleware/auth.js";
import User from "../models/User.js";
import { v2 as cloudinary } from "cloudinary";

const router = Router();

// Cloudinary Config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer Setup (Memory Storage for Cloudinary)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
});

// Aapke purane routes (Inko mat chhero)
router.use(protect);
router.get("/", getProfile);
router.patch("/", updateProfile);
router.delete("/", deleteProfile);

// ==========================================
// NAYA CODE: Profile Picture Upload Routes
// ==========================================

router.put("/picture", upload.single("profileImage"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const user = await User.findById(req.user._id);
    
    // Purani picture delete karein agar majood hai
    if (user.profileImage) {
      const publicId = user.profileImage.split("/").pop().split(".")[0];
      await cloudinary.uploader.destroy(`campusconnect/profiles/${publicId}`);
    }

    // Nayi picture upload karein
    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const dataURI = `data:${req.file.mimetype};base64,${b64}`;
    
    const result = await cloudinary.uploader.upload(dataURI, {
      folder: "campusconnect/profiles",
      transformation: [{ width: 400, height: 400, crop: "fill" }],
    });

    // Database mein save karein (profileImage field mein)
    user.profileImage = result.secure_url;
    await user.save();

    res.json({ 
      message: "Profile picture updated successfully", 
      profileImage: result.secure_url 
    });
  } catch (err) {
    console.error("Profile Picture Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/picture", async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user.profileImage) {
      const publicId = user.profileImage.split("/").pop().split(".")[0];
      await cloudinary.uploader.destroy(`campusconnect/profiles/${publicId}`);
      user.profileImage = null;
      await user.save();
    }
    res.json({ message: "Profile picture removed" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;